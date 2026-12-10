import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, collection } from 'firebase/firestore';
import { firebaseConfig as localFirebaseConfig } from './firebaseConfig';
import {
  Users, Play, Copy, Check, Volume2, VolumeX, MessageSquare, Send,
  Building2, Home, Gavel, ArrowLeftRight, ShieldAlert, Trophy, Sparkles,
  LogOut, Plus, Trash2, HelpCircle, DollarSign, Award, X, ChevronRight,
  RotateCcw, UserPlus, Wifi, Cpu, Lock, Unlock, AlertTriangle
} from 'lucide-react';

// ============================================================================
// FIREBASE INITIALIZATION (MANDATORY ENVIRONMENT CONFIG)
// ============================================================================
const firebaseConfig = typeof __firebase_config !== 'undefined'
  ? JSON.parse(__firebase_config)
  : localFirebaseConfig;
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'monopoly-royale-v1';

// ============================================================================
// OFFICIAL MONOPOLY DATA & CONSTANTS
// ============================================================================
const TOKENS = [
  { id: 'hat', name: 'Top Hat', emoji: '🎩', color: '#f59e0b', bg: 'from-amber-400 to-amber-600' },
  { id: 'car', name: 'Racecar', emoji: '🏎️', color: '#ef4444', bg: 'from-red-500 to-rose-700' },
  { id: 'dog', name: 'Scottie Dog', emoji: '🐕', color: '#3b82f6', bg: 'from-blue-400 to-indigo-600' },
  { id: 'ship', name: 'Battleship', emoji: '🚢', color: '#06b6d4', bg: 'from-cyan-400 to-teal-600' },
  { id: 'thimble', name: 'Thimble', emoji: '🪡', color: '#a855f7', bg: 'from-purple-400 to-violet-700' },
  { id: 'boot', name: 'Boot', emoji: '👢', color: '#84cc16', bg: 'from-lime-400 to-green-600' },
  { id: 'barrow', name: 'Wheelbarrow', emoji: '🛒', color: '#ec4899', bg: 'from-pink-400 to-rose-600' },
  { id: 'cat', name: 'Hazel Cat', emoji: '🐈', color: '#14b8a6', bg: 'from-emerald-400 to-teal-700' },
];

const COLOR_GROUPS = {
  brown: { name: 'Brown', hex: '#7c3f1d', text: '#ffffff', spaces: [1, 3] },
  lightblue: { name: 'Light Blue', hex: '#7dd3fc', text: '#0f172a', spaces: [6, 8, 9] },
  pink: { name: 'Pink', hex: '#d946ef', text: '#ffffff', spaces: [11, 13, 14] },
  orange: { name: 'Orange', hex: '#f97316', text: '#ffffff', spaces: [16, 18, 19] },
  red: { name: 'Red', hex: '#dc2626', text: '#ffffff', spaces: [21, 23, 24] },
  yellow: { name: 'Yellow', hex: '#eab308', text: '#0f172a', spaces: [26, 27, 29] },
  green: { name: 'Green', hex: '#16a34a', text: '#ffffff', spaces: [31, 32, 34] },
  darkblue: { name: 'Dark Blue', hex: '#1d4ed8', text: '#ffffff', spaces: [37, 39] },
  railroad: { name: 'Railroad', hex: '#334155', text: '#ffffff', spaces: [5, 15, 25, 35] },
  utility: { name: 'Utility', hex: '#64748b', text: '#ffffff', spaces: [12, 28] },
};

const BOARD_SPACES = [
  { id: 0, name: 'GO', short: 'GO', type: 'go' },
  { id: 1, name: 'Mediterranean Avenue', short: 'Mediterranean', type: 'property', group: 'brown', price: 60, rent: [2, 10, 30, 90, 160, 250], houseCost: 50, mortgage: 30 },
  { id: 2, name: 'Community Chest', short: 'Comm. Chest', type: 'chest' },
  { id: 3, name: 'Baltic Avenue', short: 'Baltic Ave', type: 'property', group: 'brown', price: 60, rent: [4, 20, 60, 180, 320, 450], houseCost: 50, mortgage: 30 },
  { id: 4, name: 'Income Tax', short: 'Income Tax', type: 'tax', amount: 200 },
  { id: 5, name: 'Reading Railroad', short: 'Reading RR', type: 'railroad', group: 'railroad', price: 200, mortgage: 100 },
  { id: 6, name: 'Oriental Avenue', short: 'Oriental Ave', type: 'property', group: 'lightblue', price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50, mortgage: 50 },
  { id: 7, name: 'Chance', short: 'Chance', type: 'chance' },
  { id: 8, name: 'Vermont Avenue', short: 'Vermont Ave', type: 'property', group: 'lightblue', price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50, mortgage: 50 },
  { id: 9, name: 'Connecticut Avenue', short: 'Connecticut', type: 'property', group: 'lightblue', price: 120, rent: [8, 40, 100, 300, 450, 600], houseCost: 50, mortgage: 60 },
  { id: 10, name: 'Jail / Just Visiting', short: 'Jail', type: 'jail' },
  { id: 11, name: 'St. Charles Place', short: 'St. Charles', type: 'property', group: 'pink', price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100, mortgage: 70 },
  { id: 12, name: 'Electric Company', short: 'Electric Co.', type: 'utility', group: 'utility', price: 150, mortgage: 75 },
  { id: 13, name: 'States Avenue', short: 'States Ave', type: 'property', group: 'pink', price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100, mortgage: 70 },
  { id: 14, name: 'Virginia Avenue', short: 'Virginia Ave', type: 'property', group: 'pink', price: 160, rent: [12, 60, 180, 500, 700, 900], houseCost: 100, mortgage: 80 },
  { id: 15, name: 'Pennsylvania Railroad', short: 'Penn. RR', type: 'railroad', group: 'railroad', price: 200, mortgage: 100 },
  { id: 16, name: 'St. James Place', short: 'St. James', type: 'property', group: 'orange', price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100, mortgage: 90 },
  { id: 17, name: 'Community Chest', short: 'Comm. Chest', type: 'chest' },
  { id: 18, name: 'Tennessee Avenue', short: 'Tennessee', type: 'property', group: 'orange', price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100, mortgage: 90 },
  { id: 19, name: 'New York Avenue', short: 'New York', type: 'property', group: 'orange', price: 200, rent: [16, 80, 220, 600, 800, 1000], houseCost: 100, mortgage: 100 },
  { id: 20, name: 'Free Parking', short: 'Free Parking', type: 'freeparking' },
  { id: 21, name: 'Kentucky Avenue', short: 'Kentucky', type: 'property', group: 'red', price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150, mortgage: 110 },
  { id: 22, name: 'Chance', short: 'Chance', type: 'chance' },
  { id: 23, name: 'Indiana Avenue', short: 'Indiana Ave', type: 'property', group: 'red', price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150, mortgage: 110 },
  { id: 24, name: 'Illinois Avenue', short: 'Illinois Ave', type: 'property', group: 'red', price: 240, rent: [20, 100, 300, 750, 925, 1100], houseCost: 150, mortgage: 120 },
  { id: 25, name: 'B. & O. Railroad', short: 'B&O RR', type: 'railroad', group: 'railroad', price: 200, mortgage: 100 },
  { id: 26, name: 'Atlantic Avenue', short: 'Atlantic Ave', type: 'property', group: 'yellow', price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150, mortgage: 130 },
  { id: 27, name: 'Ventnor Avenue', short: 'Ventnor Ave', type: 'property', group: 'yellow', price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150, mortgage: 130 },
  { id: 28, name: 'Water Works', short: 'Water Works', type: 'utility', group: 'utility', price: 150, mortgage: 75 },
  { id: 29, name: 'Marvin Gardens', short: 'Marvin Gdns', type: 'property', group: 'yellow', price: 280, rent: [24, 120, 360, 850, 1025, 1200], houseCost: 150, mortgage: 140 },
  { id: 30, name: 'Go To Jail', short: 'Go To Jail', type: 'gotojail' },
  { id: 31, name: 'Pacific Avenue', short: 'Pacific Ave', type: 'property', group: 'green', price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200, mortgage: 150 },
  { id: 32, name: 'North Carolina Avenue', short: 'N. Carolina', type: 'property', group: 'green', price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200, mortgage: 150 },
  { id: 33, name: 'Community Chest', short: 'Comm. Chest', type: 'chest' },
  { id: 34, name: 'Pennsylvania Avenue', short: 'Penn. Ave', type: 'property', group: 'green', price: 320, rent: [28, 150, 450, 1000, 1200, 1400], houseCost: 200, mortgage: 160 },
  { id: 35, name: 'Short Line Railroad', short: 'Short Line', type: 'railroad', group: 'railroad', price: 200, mortgage: 100 },
  { id: 36, name: 'Chance', short: 'Chance', type: 'chance' },
  { id: 37, name: 'Park Place', short: 'Park Place', type: 'property', group: 'darkblue', price: 350, rent: [35, 175, 500, 1100, 1300, 1500], houseCost: 200, mortgage: 175 },
  { id: 38, name: 'Luxury Tax', short: 'Luxury Tax', type: 'tax', amount: 100 },
  { id: 39, name: 'Boardwalk', short: 'Boardwalk', type: 'property', group: 'darkblue', price: 400, rent: [50, 200, 600, 1400, 1700, 2000], houseCost: 200, mortgage: 200 },
];

const CHANCE_CARDS = [
  { id: 'ch1', text: 'Advance to Boardwalk.', action: 'move', target: 39 },
  { id: 'ch2', text: 'Advance to GO (Collect $200).', action: 'move', target: 0 },
  { id: 'ch3', text: 'Advance to Illinois Avenue. If you pass GO, collect $200.', action: 'move', target: 24 },
  { id: 'ch4', text: 'Advance to St. Charles Place. If you pass GO, collect $200.', action: 'move', target: 11 },
  { id: 'ch5', text: 'Advance to the nearest Railroad. If unowned, you may buy it from the Bank. If owned, pay owner twice the rental to which they are otherwise entitled.', action: 'nearest_rr' },
  { id: 'ch6', text: 'Advance to the nearest Railroad. If unowned, you may buy it from the Bank. If owned, pay owner twice the rental to which they are otherwise entitled.', action: 'nearest_rr' },
  { id: 'ch7', text: 'Advance token to nearest Utility. If unowned, you may buy it from the Bank. If owned, throw dice and pay owner a total ten times amount thrown.', action: 'nearest_util' },
  { id: 'ch8', text: 'Bank pays you dividend of $50.', action: 'collect', amount: 50 },
  { id: 'ch9', text: 'Get Out of Jail Free. This card may be kept until needed or traded.', action: 'goojf' },
  { id: 'ch10', text: 'Go Back 3 Spaces.', action: 'back', steps: 3 },
  { id: 'ch11', text: 'Go to Jail. Go directly to Jail, do not pass GO, do not collect $200.', action: 'jail' },
  { id: 'ch12', text: 'Make general repairs on all your property: For each house pay $25, For each hotel pay $100.', action: 'repairs', house: 25, hotel: 100 },
  { id: 'ch13', text: 'Speeding fine $15.', action: 'pay', amount: 15 },
  { id: 'ch14', text: 'Take a trip to Reading Railroad. If you pass GO, collect $200.', action: 'move', target: 5 },
  { id: 'ch15', text: 'You have been elected Chairman of the Board. Pay each player $50.', action: 'pay_each', amount: 50 },
  { id: 'ch16', text: 'Your building loan matures. Collect $150.', action: 'collect', amount: 150 },
];

const CHEST_CARDS = [
  { id: 'cc1', text: 'Advance to GO (Collect $200).', action: 'move', target: 0 },
  { id: 'cc2', text: 'Bank error in your favor. Collect $200.', action: 'collect', amount: 200 },
  { id: 'cc3', text: "Doctor's fee. Pay $50.", action: 'pay', amount: 50 },
  { id: 'cc4', text: 'From sale of stock you get $50.', action: 'collect', amount: 50 },
  { id: 'cc5', text: 'Get Out of Jail Free. This card may be kept until needed or traded.', action: 'goojf' },
  { id: 'cc6', text: 'Go to Jail. Go directly to Jail, do not pass GO, do not collect $200.', action: 'jail' },
  { id: 'cc7', text: 'Holiday fund matures. Receive $100.', action: 'collect', amount: 100 },
  { id: 'cc8', text: 'Income tax refund. Collect $20.', action: 'collect', amount: 20 },
  { id: 'cc9', text: 'It is your birthday. Collect $10 from every player.', action: 'collect_each', amount: 10 },
  { id: 'cc10', text: 'Life insurance matures. Collect $100.', action: 'collect', amount: 100 },
  { id: 'cc11', text: 'Pay hospital fees of $100.', action: 'pay', amount: 100 },
  { id: 'cc12', text: 'Pay school fees of $50.', action: 'pay', amount: 50 },
  { id: 'cc13', text: 'Receive $25 consultancy fee.', action: 'collect', amount: 25 },
  { id: 'cc14', text: 'You are assessed for street repair: $40 per house, $115 per hotel.', action: 'repairs', house: 40, hotel: 115 },
  { id: 'cc15', text: 'You have won second prize in a beauty contest. Collect $10.', action: 'collect', amount: 10 },
  { id: 'cc16', text: 'You inherit $100.', action: 'collect', amount: 100 },
];

const EMOTES = ['🎉', '😱', '💸', '🤝', '😂', '🔥'];
const AI_NAMES = ['Baron Sterling', 'Duchess Vance', 'Tycoon Mercer', 'Lady Astoria', 'Magnate Knox'];

// ============================================================================
// PROCEDURAL WEB AUDIO ENGINE
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  play(type) {
    if (this.muted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      if (type === 'dice') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.16);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === 'step') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'cash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'card') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.linearRampToValueAtTime(640, now + 0.14);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (type === 'jail') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(95, now + 0.45);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      } else if (type === 'gavel') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.connect(g);
          g.connect(this.ctx.destination);
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, now + i * 0.11);
          g.gain.setValueAtTime(0.16, now + i * 0.11);
          g.gain.exponentialRampToValueAtTime(0.005, now + i * 0.11 + 0.4);
          o.start(now + i * 0.11);
          o.stop(now + i * 0.11 + 0.4);
        });
      }
    } catch (_) {}
  }
}
const sfx = new SoundEngine();

// ============================================================================
// HELPER & RULE ENGINE FUNCTIONS
// ============================================================================
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function getBoardGridCoords(spaceId) {
  // Returns { row: 1..11, col: 1..11, side: 'bottom'|'left'|'top'|'right'|'corner' }
  if (spaceId === 0) return { row: 11, col: 11, side: 'corner' };
  if (spaceId > 0 && spaceId < 10) return { row: 11, col: 11 - spaceId, side: 'bottom' };
  if (spaceId === 10) return { row: 11, col: 1, side: 'corner' };
  if (spaceId > 10 && spaceId < 20) return { row: 11 - (spaceId - 10), col: 1, side: 'left' };
  if (spaceId === 20) return { row: 1, col: 1, side: 'corner' };
  if (spaceId > 20 && spaceId < 30) return { row: 1, col: 1 + (spaceId - 20), side: 'top' };
  if (spaceId === 30) return { row: 1, col: 11, side: 'corner' };
  return { row: 1 + (spaceId - 30), col: 11, side: 'right' };
}

function getSpaceCenterPercent(spaceId) {
  // Approximate center % (0..100) on the 13x13 weighted board (corners = 1.6fr, edges = 1fr => total = 12.2fr)
  const total = 12.2;
  const cornerCenter = 0.8;
  const edgePos = (idx) => 1.6 + (idx - 0.5) * 1.0;

  let x = 0, y = 0;
  if (spaceId === 0) { x = total - cornerCenter; y = total - cornerCenter; }
  else if (spaceId < 10) { x = total - edgePos(spaceId); y = total - cornerCenter; }
  else if (spaceId === 10) { x = cornerCenter; y = total - cornerCenter; }
  else if (spaceId < 20) { x = cornerCenter; y = total - edgePos(spaceId - 10); }
  else if (spaceId === 20) { x = cornerCenter; y = cornerCenter; }
  else if (spaceId < 30) { x = edgePos(spaceId - 20); y = cornerCenter; }
  else if (spaceId === 30) { x = total - cornerCenter; y = cornerCenter; }
  else { x = total - cornerCenter; y = edgePos(spaceId - 30); }

  return { x: (x / total) * 100, y: (y / total) * 100 };
}

function calculateBankSupply(properties) {
  let usedHouses = 0;
  let usedHotels = 0;
  Object.values(properties || {}).forEach((prop) => {
    if (prop.houses === 5) usedHotels += 1;
    else if (prop.houses > 0) usedHouses += prop.houses;
  });
  return {
    housesRemaining: Math.max(0, 32 - usedHouses),
    hotelsRemaining: Math.max(0, 12 - usedHotels),
  };
}

function playerOwnsFullSet(ownerId, group, properties) {
  if (!ownerId || !group || !COLOR_GROUPS[group]) return false;
  const groupSpaces = COLOR_GROUPS[group].spaces;
  return groupSpaces.every((id) => properties[id]?.ownerId === ownerId);
}

function calculateRent(spaceId, properties, diceTotal, multiplier = 1) {
  const space = BOARD_SPACES[spaceId];
  const prop = properties[spaceId];
  if (!space || !prop || !prop.ownerId || prop.mortgaged) return 0;

  if (space.type === 'property') {
    const houses = prop.houses || 0;
    if (houses > 0) {
      return space.rent[houses];
    }
    const ownsSet = playerOwnsFullSet(prop.ownerId, space.group, properties);
    return (ownsSet ? space.rent[0] * 2 : space.rent[0]) * multiplier;
  }

  if (space.type === 'railroad') {
    const ownedCount = COLOR_GROUPS.railroad.spaces.filter(
      (id) => properties[id]?.ownerId === prop.ownerId
    ).length;
    const baseRent = 25 * Math.pow(2, Math.max(0, ownedCount - 1));
    return baseRent * multiplier;
  }

  if (space.type === 'utility') {
    if (multiplier === 10) return (diceTotal || 7) * 10;
    const ownedCount = COLOR_GROUPS.utility.spaces.filter(
      (id) => properties[id]?.ownerId === prop.ownerId
    ).length;
    return (diceTotal || 7) * (ownedCount >= 2 ? 10 : 4);
  }

  return 0;
}

function calculateNetWorth(player, properties) {
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  Object.entries(properties || {}).forEach(([idStr, prop]) => {
    if (prop.ownerId === player.id) {
      const space = BOARD_SPACES[Number(idStr)];
      total += prop.mortgaged ? space.mortgage : space.price;
      if (prop.houses > 0 && space.houseCost) {
        total += prop.houses * space.houseCost;
      }
    }
  });
  return total;
}

function canBuildOnSpace(spaceId, playerId, properties, playerCash) {
  const space = BOARD_SPACES[spaceId];
  if (!space || space.type !== 'property') return { ok: false, reason: 'Not buildable' };
  const prop = properties[spaceId];
  if (!prop || prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (prop.mortgaged) return { ok: false, reason: 'Property is mortgaged' };
  if ((prop.houses || 0) >= 5) return { ok: false, reason: 'Hotel already built' };
  if (playerCash < space.houseCost) return { ok: false, reason: 'Insufficient cash' };

  const groupSpaces = COLOR_GROUPS[space.group].spaces;
  if (!groupSpaces.every((id) => properties[id]?.ownerId === playerId)) {
    return { ok: false, reason: 'Must own full color set' };
  }
  if (groupSpaces.some((id) => properties[id]?.mortgaged)) {
    return { ok: false, reason: 'Unmortgage all properties in set first' };
  }

  const minHouses = Math.min(...groupSpaces.map((id) => properties[id]?.houses || 0));
  if ((prop.houses || 0) > minHouses) {
    return { ok: false, reason: 'Must build evenly across color set' };
  }

  const { housesRemaining, hotelsRemaining } = calculateBankSupply(properties);
  if ((prop.houses || 0) === 4) {
    if (hotelsRemaining <= 0) return { ok: false, reason: 'No Hotels left in Bank' };
  } else {
    if (housesRemaining <= 0) return { ok: false, reason: 'No Houses left in Bank' };
  }
  return { ok: true };
}

function canSellBuildingOnSpace(spaceId, playerId, properties) {
  const space = BOARD_SPACES[spaceId];
  if (!space || space.type !== 'property') return { ok: false, reason: 'No buildings' };
  const prop = properties[spaceId];
  if (!prop || prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  const currentHouses = prop.houses || 0;
  if (currentHouses <= 0) return { ok: false, reason: 'No buildings to sell' };

  const groupSpaces = COLOR_GROUPS[space.group].spaces;
  const maxHouses = Math.max(...groupSpaces.map((id) => properties[id]?.houses || 0));
  if (currentHouses < maxHouses) {
    return { ok: false, reason: 'Must sell evenly across color set' };
  }

  if (currentHouses === 5) {
    const { housesRemaining } = calculateBankSupply(properties);
    if (housesRemaining < 4) {
      return { ok: false, reason: 'Bank needs 4 houses to downgrade hotel' };
    }
  }
  return { ok: true };
}

function canMortgageSpace(spaceId, playerId, properties) {
  const space = BOARD_SPACES[spaceId];
  const prop = properties[spaceId];
  if (!space || !prop || prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (prop.mortgaged) return { ok: false, reason: 'Already mortgaged' };
  if ((prop.houses || 0) > 0) return { ok: false, reason: 'Sell buildings first' };
  if (space.group && COLOR_GROUPS[space.group]) {
    const hasAnyBuildings = COLOR_GROUPS[space.group].spaces.some(
      (id) => (properties[id]?.houses || 0) > 0
    );
    if (hasAnyBuildings) return { ok: false, reason: 'Sell all buildings in color group first' };
  }
  return { ok: true };
}

function createInitialGameState(playersList) {
  const chanceDeck = shuffleArray(CHANCE_CARDS.map((c) => c.id));
  const chestDeck = shuffleArray(CHEST_CARDS.map((c) => c.id));
  const formattedPlayers = playersList.map((p, idx) => ({
    ...p,
    order: idx,
    cash: 1500,
    position: 0,
    inJail: false,
    jailTurns: 0,
    goojfCards: 0,
    bankrupt: false,
  }));

  return {
    status: 'playing',
    players: formattedPlayers,
    currentTurnIndex: 0,
    turnPhase: 'PRE_ROLL', // PRE_ROLL, BUY_DECISION, AUCTION, CARD_REVEAL, DEBT_RESOLUTION, POST_ROLL, GAME_OVER
    doublesCount: 0,
    hasRolledThisTurn: false,
    dice: [1, 1],
    diceRollId: 0,
    properties: {},
    chanceDeck,
    chestDeck,
    activeCard: null,
    pendingBuySpace: null,
    pendingRentMultiplier: 1,
    auction: null,
    debt: null,
    tradeOffer: null,
    pendingMortgagedTransfers: [],
    logs: [
      {
        id: Date.now(),
        text: `Welcome to MONOPOLY ROYALE Ken X Kasy! ${formattedPlayers[0].name} rolls first.`,
        type: 'system',
        ts: Date.now(),
      },
    ],
    chat: [],
    emotes: [],
    winnerId: null,
    updatedAt: Date.now(),
  };
}

// ============================================================================
// SUB-COMPONENTS: DICE, DEED CARD, MODALS
// ============================================================================
function DieFace({ value, rolling }) {
  const pipMap = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const pips = pipMap[value] || [4];
  return (
    <div
      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-white via-slate-100 to-slate-200 shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_2px_2px_#fff] border border-slate-300 grid grid-cols-3 grid-rows-3 p-2 gap-0.5 transition-transform duration-300 ${
        rolling ? 'animate-spin scale-110' : 'hover:scale-105'
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-center">
          {pips.includes(idx) && (
            <span
              className={`w-2.5 h-2.5 rounded-full shadow-inner ${
                value === 1 || value === 4 ? 'bg-red-600' : 'bg-slate-900'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function TitleDeedModal({ spaceId, gameState, myPlayerId, onClose, onAction }) {
  if (spaceId === null || spaceId === undefined) return null;
  const space = BOARD_SPACES[spaceId];
  if (!space) return null;

  const prop = gameState.properties?.[spaceId] || { ownerId: null, houses: 0, mortgaged: false };
  const owner = gameState.players.find((p) => p.id === prop.ownerId);
  const groupInfo = space.group ? COLOR_GROUPS[space.group] : null;
  const isMyProp = owner && owner.id === myPlayerId;
  const unmortgageCost = Math.ceil((space.mortgage || 0) * 1.1);

  const buildCheck = isMyProp
    ? canBuildOnSpace(spaceId, myPlayerId, gameState.properties, owner.cash)
    : { ok: false };
  const sellCheck = isMyProp
    ? canSellBuildingOnSpace(spaceId, myPlayerId, gameState.properties)
    : { ok: false };
  const mortgageCheck = isMyProp
    ? canMortgageSpace(spaceId, myPlayerId, gameState.properties)
    : { ok: false };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Banner */}
        <div
          className="p-4 text-center relative border-b border-white/10"
          style={{
            backgroundColor: groupInfo ? groupInfo.hex : '#1e293b',
            color: groupInfo ? groupInfo.text : '#ffffff',
          }}
        >
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-full bg-black/25 hover:bg-black/40 text-current transition"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="text-[10px] uppercase tracking-[0.2em] opacity-85 font-bold">
            {space.type === 'property' ? 'Title Deed' : space.type.toUpperCase()}
          </div>
          <h3 className="text-xl font-black tracking-tight mt-0.5">{space.name}</h3>
        </div>

        <div className="p-5 space-y-4">
          {space.price ? (
            <>
              <div className="flex items-center justify-between text-sm bg-slate-800/80 px-3.5 py-2.5 rounded-xl border border-white/5">
                <span className="text-slate-400">Purchase Price</span>
                <span className="font-bold text-amber-400 text-base">${space.price}</span>
              </div>

              {space.type === 'property' && (
                <div className="bg-slate-950/60 rounded-xl p-3.5 border border-white/5 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Base Rent</span>
                    <span className="font-semibold">${space.rent[0]}</span>
                  </div>
                  <div className="flex justify-between text-emerald-400/90">
                    <span>Full Color Set Rent</span>
                    <span className="font-semibold">${space.rent[0] * 2}</span>
                  </div>
                  <div className="border-t border-white/10 my-1.5 pt-1.5 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">With 1 House</span>
                      <span className="font-semibold">${space.rent[1]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">With 2 Houses</span>
                      <span className="font-semibold">${space.rent[2]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">With 3 Houses</span>
                      <span className="font-semibold">${space.rent[3]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">With 4 Houses</span>
                      <span className="font-semibold">${space.rent[4]}</span>
                    </div>
                    <div className="flex justify-between text-amber-300 font-bold pt-1 border-t border-white/5">
                      <span>With HOTEL</span>
                      <span>${space.rent[5]}</span>
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-2 flex justify-between text-xs text-slate-400">
                    <span>House / Hotel Cost</span>
                    <span className="text-slate-200 font-medium">${space.houseCost} each</span>
                  </div>
                </div>
              )}

              {space.type === 'railroad' && (
                <div className="bg-slate-950/60 rounded-xl p-3.5 border border-white/5 space-y-1.5 text-sm">
                  <div className="flex justify-between"><span>1 Railroad Owned</span><span className="font-bold">$25</span></div>
                  <div className="flex justify-between"><span>2 Railroads Owned</span><span className="font-bold">$50</span></div>
                  <div className="flex justify-between"><span>3 Railroads Owned</span><span className="font-bold">$100</span></div>
                  <div className="flex justify-between text-amber-300"><span>4 Railroads Owned</span><span className="font-bold">$200</span></div>
                </div>
              )}

              {space.type === 'utility' && (
                <div className="bg-slate-950/60 rounded-xl p-3.5 border border-white/5 space-y-2 text-sm text-slate-300">
                  <p>If 1 Utility is owned, rent is <strong className="text-white">4×</strong> amount shown on dice.</p>
                  <p>If both Utilities are owned, rent is <strong className="text-amber-300">10×</strong> amount shown on dice.</p>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>Mortgage Value: <strong className="text-slate-200">${space.mortgage}</strong></span>
                <span>Unmortgage: <strong className="text-slate-200">${unmortgageCost}</strong></span>
              </div>

              {/* Ownership Status */}
              <div className="bg-slate-800/90 rounded-xl p-3 border border-white/10 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Owner</span>
                {owner ? (
                  <div className="flex items-center gap-2">
                    <span>{TOKENS.find((t) => t.id === owner.token)?.emoji}</span>
                    <span className="font-bold text-sm">{owner.name}</span>
                    {prop.mortgaged && (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 rounded-full">
                        MORTGAGED
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-emerald-400 font-bold text-sm">Available (Unowned)</span>
                )}
              </div>

              {/* Owner Management Controls */}
              {isMyProp && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {space.type === 'property' && (
                    <>
                      <button
                        disabled={!buildCheck.ok}
                        onClick={() => onAction('BUILD', spaceId)}
                        title={buildCheck.reason || ''}
                        className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <Home className="w-3.5 h-3.5" />
                        {(prop.houses || 0) === 4 ? `Hotel ($${space.houseCost})` : `Build ($${space.houseCost})`}
                      </button>
                      <button
                        disabled={!sellCheck.ok}
                        onClick={() => onAction('SELL_BUILDING', spaceId)}
                        title={sellCheck.reason || ''}
                        className="px-3 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        Sell (+${space.houseCost / 2})
                      </button>
                    </>
                  )}
                  {!prop.mortgaged ? (
                    <button
                      disabled={!mortgageCheck.ok}
                      onClick={() => onAction('MORTGAGE', spaceId)}
                      title={mortgageCheck.reason || ''}
                      className="col-span-2 px-3 py-2.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Mortgage (+${space.mortgage})
                    </button>
                  ) : (
                    <button
                      disabled={owner.cash < unmortgageCost}
                      onClick={() => onAction('UNMORTGAGE', spaceId)}
                      className="col-span-2 px-3 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      Unmortgage (-${unmortgageCost})
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-sm text-slate-300 bg-slate-800/60 p-4 rounded-xl leading-relaxed">
              {space.type === 'go' && 'Collect $200 salary every time you pass or land on GO.'}
              {space.type === 'jail' && 'If you are not sent here, you are Just Visiting with no penalty.'}
              {space.type === 'freeparking' && 'Official Rule: Free resting space. No money or rewards collected.'}
              {space.type === 'gotojail' && 'Go directly to Jail. Do not pass GO, do not collect $200.'}
              {space.type === 'tax' && `Pay $${space.amount} tax directly to the Bank.`}
              {space.type === 'chance' && 'Draw the top Chance card and follow its instructions immediately.'}
              {space.type === 'chest' && 'Draw the top Community Chest card and follow its instructions immediately.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TradeBuilderModal({ gameState, myPlayerId, onClose, onProposeTrade }) {
  const me = gameState.players.find((p) => p.id === myPlayerId);
  const activeOthers = gameState.players.filter((p) => p.id !== myPlayerId && !p.bankrupt);

  const [targetId, setTargetId] = useState(activeOthers[0]?.id || '');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState([]);
  const [requestProps, setRequestProps] = useState([]);
  const [offerGoojf, setOfferGoojf] = useState(0);
  const [requestGoojf, setRequestGoojf] = useState(0);

  const targetPlayer = gameState.players.find((p) => p.id === targetId);

  const isSpaceTradeable = (spaceId) => {
    const space = BOARD_SPACES[spaceId];
    if (!space?.group || !COLOR_GROUPS[space.group]) return true;
    return !COLOR_GROUPS[space.group].spaces.some((id) => (gameState.properties[id]?.houses || 0) > 0);
  };

  const myProps = Object.entries(gameState.properties || {})
    .filter(([id, p]) => p.ownerId === myPlayerId && isSpaceTradeable(Number(id)))
    .map(([id]) => Number(id));

  const theirProps = Object.entries(gameState.properties || {})
    .filter(([id, p]) => p.ownerId === targetId && isSpaceTradeable(Number(id)))
    .map(([id]) => Number(id));

  const toggleItem = (list, setList, id) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = () => {
    if (!targetPlayer) return;
    onProposeTrade({
      fromId: myPlayerId,
      toId: targetId,
      offerCash: Math.min(me.cash, Math.max(0, Number(offerCash) || 0)),
      requestCash: Math.min(targetPlayer.cash, Math.max(0, Number(requestCash) || 0)),
      offerProps,
      requestProps,
      offerGoojf: Math.min(me.goojfCards || 0, offerGoojf),
      requestGoojf: Math.min(targetPlayer.goojfCards || 0, requestGoojf),
    });
    onClose();
  };

  if (!me || activeOthers.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl overflow-hidden text-slate-100 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-gradient-to-r from-emerald-950 to-slate-900 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ArrowLeftRight className="w-5 h-5 text-emerald-400" />
            <h3 className="font-black text-lg">Propose Trade Deal</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wider text-slate-400 font-bold block mb-1.5">Trading Partner</label>
            <div className="flex flex-wrap gap-2">
              {activeOthers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setTargetId(p.id);
                    setRequestProps([]);
                    setRequestCash(0);
                    setRequestGoojf(0);
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 transition ${
                    targetId === p.id
                      ? 'bg-emerald-600/30 border-emerald-400 text-white'
                      : 'bg-slate-800/70 border-white/10 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span>{TOKENS.find((t) => t.id === p.token)?.emoji}</span>
                  <span>{p.name}</span>
                  <span className="text-xs text-amber-400">${p.cash}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Your Offer */}
            <div className="bg-slate-950/70 border border-emerald-500/20 rounded-xl p-3.5 space-y-3">
              <div className="font-bold text-emerald-400 text-sm flex justify-between">
                <span>You Offer ({me.name})</span>
                <span className="text-slate-400 text-xs">Max ${me.cash}</span>
              </div>
              <div>
                <label className="text-xs text-slate-400">Cash ($)</label>
                <input
                  type="number"
                  min={0}
                  max={me.cash}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Number(e.target.value))}
                  className="w-full mt-1 bg-slate-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm font-bold text-amber-300"
                />
              </div>
              {(me.goojfCards || 0) > 0 && (
                <label className="flex items-center gap-2 text-xs cursor-pointer bg-slate-900 p-2 rounded-lg border border-white/5">
                  <input
                    type="checkbox"
                    checked={offerGoojf > 0}
                    onChange={(e) => setOfferGoojf(e.target.checked ? 1 : 0)}
                  />
                  <span>Include Get Out of Jail Free Card</span>
                </label>
              )}
              <div>
                <div className="text-xs text-slate-400 mb-1.5">Unbuilt Properties ({offerProps.length} selected)</div>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {myProps.length === 0 && <div className="text-xs text-slate-500 italic">No eligible properties</div>}
                  {myProps.map((id) => {
                    const sp = BOARD_SPACES[id];
                    const grp = COLOR_GROUPS[sp.group];
                    const isMort = gameState.properties[id]?.mortgaged;
                    return (
                      <button
                        key={id}
                        onClick={() => toggleItem(offerProps, setOfferProps, id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between border transition ${
                          offerProps.includes(id)
                            ? 'bg-emerald-600/30 border-emerald-400'
                            : 'bg-slate-900/90 border-white/5 hover:border-white/20'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: grp?.hex }} />
                          {sp.name}
                        </span>
                        {isMort && <span className="text-[10px] text-rose-400">MORT</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Their Offer */}
            <div className="bg-slate-950/70 border border-amber-500/20 rounded-xl p-3.5 space-y-3">
              <div className="font-bold text-amber-400 text-sm flex justify-between">
                <span>You Request ({targetPlayer?.name})</span>
                <span className="text-slate-400 text-xs">Max ${targetPlayer?.cash || 0}</span>
              </div>
              <div>
                <label className="text-xs text-slate-400">Cash ($)</label>
                <input
                  type="number"
                  min={0}
                  max={targetPlayer?.cash || 0}
                  value={requestCash}
                  onChange={(e) => setRequestCash(Number(e.target.value))}
                  className="w-full mt-1 bg-slate-900 border border-white/10 rounded-lg px-3 py-1.5 text-sm font-bold text-amber-300"
                />
              </div>
              {(targetPlayer?.goojfCards || 0) > 0 && (
                <label className="flex items-center gap-2 text-xs cursor-pointer bg-slate-900 p-2 rounded-lg border border-white/5">
                  <input
                    type="checkbox"
                    checked={requestGoojf > 0}
                    onChange={(e) => setRequestGoojf(e.target.checked ? 1 : 0)}
                  />
                  <span>Request Get Out of Jail Free Card</span>
                </label>
              )}
              <div>
                <div className="text-xs text-slate-400 mb-1.5">Unbuilt Properties ({requestProps.length} selected)</div>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {theirProps.length === 0 && <div className="text-xs text-slate-500 italic">No eligible properties</div>}
                  {theirProps.map((id) => {
                    const sp = BOARD_SPACES[id];
                    const grp = COLOR_GROUPS[sp.group];
                    const isMort = gameState.properties[id]?.mortgaged;
                    return (
                      <button
                        key={id}
                        onClick={() => toggleItem(requestProps, setRequestProps, id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between border transition ${
                          requestProps.includes(id)
                            ? 'bg-amber-600/30 border-amber-400'
                            : 'bg-slate-900/90 border-white/5 hover:border-white/20'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: grp?.hex }} />
                          {sp.name}
                        </span>
                        {isMort && <span className="text-[10px] text-rose-400">MORT</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-950/90 border-t border-white/10 flex justify-end gap-2.5">
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-sm shadow-lg"
          >
            Send Trade Offer
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // Auth & Session
  const [user, setUser] = useState(null);
  const [sessionId] = useState(() => {
    const saved = sessionStorage.getItem('mr_session_id');
    if (saved) return saved;
    const id = 'p_' + Math.random().toString(36).slice(2, 11);
    sessionStorage.setItem('mr_session_id', id);
    return id;
  });

  // Lobby / Navigation State
  const [screen, setScreen] = useState('HOME'); // HOME, LOBBY, GAME
  const [mode, setMode] = useState('ONLINE'); // ONLINE, SOLO
  const [roomCode, setRoomCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || sessionStorage.getItem('mr_active_room') || '').toUpperCase();
  });
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [playerName, setPlayerName] = useState(() => sessionStorage.getItem('mr_player_name') || '');
  const [selectedToken, setSelectedToken] = useState('hat');
  const [roomData, setRoomData] = useState(null);
  const [localGame, setLocalGame] = useState(null);
  const [lobbyError, setLobbyError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // UI & Animation State
  const [muted, setMuted] = useState(false);
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [visualPositions, setVisualPositions] = useState({});
  const [cashDeltas, setCashDeltas] = useState({});
  const [inspectedSpace, setInspectedSpace] = useState(null);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [activeTab, setActiveTab] = useState('LOG'); // LOG, CHAT
  const [chatInput, setChatInput] = useState('');
  const [customBid, setCustomBid] = useState('');

  const prevCashRef = useRef({});
  const prevPositionsRef = useRef({});
  const prevDiceRollIdRef = useRef(0);
  const aiTimerRef = useRef(null);

  useEffect(() => {
    sfx.muted = muted;
  }, [muted]);

  // 1. Firebase Auth Initialization (RULE 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, setUser);
    return () => unsub();
  }, []);

  // 2. Real-time Firestore Room Subscription (RULE 1 & RULE 3)
  useEffect(() => {
    if (!user || mode !== 'ONLINE' || !roomCode || screen === 'HOME') return;
    const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'rooms', roomCode);
    const unsub = onSnapshot(
      roomRef,
      (snap) => {
        if (!snap.exists()) {
          setLobbyError('Room no longer exists.');
          setScreen('HOME');
          sessionStorage.removeItem('mr_active_room');
          return;
        }
        const data = snap.data();
        setRoomData(data);
        if (data.gameState && data.gameState.status === 'playing' && screen === 'LOBBY') {
          setScreen('GAME');
        }
      },
      (err) => {
        console.error('Room listener error:', err);
        setLobbyError('Connection issue. Retrying...');
      }
    );
    return () => unsub();
  }, [user, mode, roomCode, screen]);

  // Auto-reconnect on refresh if active room saved
  useEffect(() => {
    if (!user || screen !== 'HOME') return;
    const savedRoom = sessionStorage.getItem('mr_active_room');
    if (savedRoom) {
      const checkRoom = async () => {
        try {
          const snap = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'rooms', savedRoom));
          if (snap.exists()) {
            const d = snap.data();
            const inRoster = (d.lobbyPlayers || []).some((p) => p.id === sessionId);
            if (inRoster) {
              setRoomCode(savedRoom);
              setMode('ONLINE');
              setRoomData(d);
              setScreen(d.gameState?.status === 'playing' ? 'GAME' : 'LOBBY');
            }
          }
        } catch (_) {}
      };
      checkRoom();
    }
  }, [user, screen, sessionId]);

  const gameState = mode === 'SOLO' ? localGame : roomData?.gameState || null;

  // Determine effective player ID for the local client (supports Pass & Play human turns in SOLO mode)
  const myPlayerId = useMemo(() => {
    if (!gameState) return sessionId;
    if (mode === 'SOLO') {
      const currentP = gameState.players[gameState.currentTurnIndex];
      if (currentP && !currentP.isAI && !currentP.bankrupt) return currentP.id;
      const firstHuman = gameState.players.find((p) => !p.isAI);
      return firstHuman ? firstHuman.id : sessionId;
    }
    return sessionId;
  }, [gameState, mode, sessionId]);

  // 3. Smooth Step-by-Step Token Animation & Cash Delta Floaters
  useEffect(() => {
    if (!gameState?.players) return;

    // Dice animation trigger
    if (gameState.diceRollId && gameState.diceRollId !== prevDiceRollIdRef.current) {
      prevDiceRollIdRef.current = gameState.diceRollId;
      setIsRollingAnim(true);
      sfx.play('dice');
      setTimeout(() => setIsRollingAnim(false), 450);
    }

    gameState.players.forEach((p) => {
      // Cash delta floater
      const prevCash = prevCashRef.current[p.id];
      if (prevCash !== undefined && prevCash !== p.cash) {
        const diff = p.cash - prevCash;
        setCashDeltas((prev) => ({ ...prev, [p.id]: { amount: diff, key: Date.now() + Math.random() } }));
        if (diff > 0) sfx.play('cash');
      }
      prevCashRef.current[p.id] = p.cash;

      // Token position hop animation
      const prevPos = prevPositionsRef.current[p.id];
      if (prevPos === undefined) {
        prevPositionsRef.current[p.id] = p.position;
        setVisualPositions((prev) => ({ ...prev, [p.id]: p.position }));
      } else if (prevPos !== p.position) {
        prevPositionsRef.current[p.id] = p.position;
        // Direct jump to Jail (10) if sent to jail
        if (p.inJail && p.position === 10) {
          sfx.play('jail');
          setVisualPositions((prev) => ({ ...prev, [p.id]: 10 }));
        } else {
          const steps = (p.position - prevPos + 40) % 40;
          if (steps > 0 && steps <= 15) {
            for (let s = 1; s <= steps; s++) {
              setTimeout(() => {
                sfx.play('step');
                setVisualPositions((prev) => ({ ...prev, [p.id]: (prevPos + s) % 40 }));
              }, s * 95);
            }
          } else {
            setVisualPositions((prev) => ({ ...prev, [p.id]: p.position }));
          }
        }
      }
    });
  }, [gameState]);

  // Persist game state helper (works seamlessly for both Firestore Online & Local Solo)
  const commitGameState = useCallback(
    async (updater) => {
      if (mode === 'SOLO') {
        setLocalGame((prev) => {
          if (!prev) return prev;
          const next = updater(JSON.parse(JSON.stringify(prev)));
          next.updatedAt = Date.now();
          return next;
        });
      } else if (roomCode && roomData?.gameState) {
        const next = updater(JSON.parse(JSON.stringify(roomData.gameState)));
        next.updatedAt = Date.now();
        try {
          await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'rooms', roomCode), {
            gameState: next,
          });
        } catch (err) {
          console.error('Failed to sync game state:', err);
        }
      }
    },
    [mode, roomCode, roomData]
  );

  // ============================================================================
  // LOBBY ACTIONS
  // ============================================================================
  const handleCreateOnlineRoom = async () => {
    if (!user) return;
    const cleanName = playerName.trim() || 'Tycoon 1';
    sessionStorage.setItem('mr_player_name', cleanName);
    const code = generateRoomCode();
    const hostPlayer = {
      id: sessionId,
      name: cleanName,
      token: selectedToken,
      ready: true,
      isHost: true,
      isAI: false,
    };
    const newRoom = {
      code,
      hostId: sessionId,
      createdAt: Date.now(),
      lobbyPlayers: [hostPlayer],
      gameState: null,
    };
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'rooms', code), newRoom);
      sessionStorage.setItem('mr_active_room', code);
      setRoomCode(code);
      setMode('ONLINE');
      setRoomData(newRoom);
      setLobbyError('');
      setScreen('LOBBY');
    } catch (err) {
      setLobbyError('Unable to create online room. Please try again.');
    }
  };

  const handleJoinOnlineRoom = async () => {
    if (!user) return;
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length < 4) {
      setLobbyError('Enter a valid 6-character room code.');
      return;
    }
    const cleanName = playerName.trim() || 'Player';
    sessionStorage.setItem('mr_player_name', cleanName);

    try {
      const roomRef = doc(db, 'artifacts', appId, 'public', 'data', 'rooms', code);
      const snap = await getDoc(roomRef);
      if (!snap.exists()) {
        setLobbyError('Room not found. Check the code and try again.');
        return;
      }
      const data = snap.data();
      const existing = (data.lobbyPlayers || []).find((p) => p.id === sessionId);
      if (!existing) {
        if (data.gameState?.status === 'playing') {
          setLobbyError('Match already in progress.');
          return;
        }
        if ((data.lobbyPlayers || []).length >= 6) {
          setLobbyError('Room is full (max 6 players).');
          return;
        }
        const usedTokens = new Set((data.lobbyPlayers || []).map((p) => p.token));
        const availToken = TOKENS.find((t) => !usedTokens.has(t.id))?.id || 'car';
        const updatedRoster = [
          ...(data.lobbyPlayers || []),
          {
            id: sessionId,
            name: cleanName,
            token: availToken,
            ready: false,
            isHost: false,
            isAI: false,
          },
        ];
        await updateDoc(roomRef, { lobbyPlayers: updatedRoster });
      }
      sessionStorage.setItem('mr_active_room', code);
      setRoomCode(code);
      setMode('ONLINE');
      setLobbyError('');
      setScreen('LOBBY');
    } catch (err) {
      setLobbyError('Error joining room.');
    }
  };

  const handleStartSoloSetup = () => {
    const cleanName = playerName.trim() || 'Player 1';
    sessionStorage.setItem('mr_player_name', cleanName);
    const used = new Set([selectedToken]);
    const ai1Token = TOKENS.find((t) => !used.has(t.id)).id;
    used.add(ai1Token);
    const ai2Token = TOKENS.find((t) => !used.has(t.id)).id;

    const initialRoster = [
      { id: sessionId, name: cleanName, token: selectedToken, ready: true, isHost: true, isAI: false },
      { id: 'ai_1', name: AI_NAMES[0], token: ai1Token, ready: true, isHost: false, isAI: true },
      { id: 'ai_2', name: AI_NAMES[1], token: ai2Token, ready: true, isHost: false, isAI: true },
    ];
    setMode('SOLO');
    setRoomData({ code: 'LOCAL', hostId: sessionId, lobbyPlayers: initialRoster });
    setScreen('LOBBY');
  };

  const updateLobbyRoster = async (newRoster) => {
    if (mode === 'SOLO') {
      setRoomData((prev) => ({ ...prev, lobbyPlayers: newRoster }));
    } else if (roomCode) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'rooms', roomCode), {
        lobbyPlayers: newRoster,
      });
    }
  };

  const handleSelectLobbyToken = (tokenId) => {
    if (!roomData) return;
    const taken = roomData.lobbyPlayers.some((p) => p.id !== sessionId && p.token === tokenId);
    if (taken) return;
    const updated = roomData.lobbyPlayers.map((p) =>
      p.id === sessionId ? { ...p, token: tokenId } : p
    );
    updateLobbyRoster(updated);
  };

  const handleToggleReady = () => {
    if (!roomData) return;
    const updated = roomData.lobbyPlayers.map((p) =>
      p.id === sessionId ? { ...p, ready: !p.ready } : p
    );
    updateLobbyRoster(updated);
  };

  const handleAddBot = () => {
    if (!roomData || roomData.lobbyPlayers.length >= 6) return;
    const usedTokens = new Set(roomData.lobbyPlayers.map((p) => p.token));
    const usedNames = new Set(roomData.lobbyPlayers.map((p) => p.name));
    const token = TOKENS.find((t) => !usedTokens.has(t.id))?.id || 'boot';
    const name = AI_NAMES.find((n) => !usedNames.has(n)) || `Bot ${roomData.lobbyPlayers.length}`;
    const newBot = {
      id: 'ai_' + Math.random().toString(36).slice(2, 7),
      name,
      token,
      ready: true,
      isHost: false,
      isAI: true,
    };
    updateLobbyRoster([...roomData.lobbyPlayers, newBot]);
  };

  const handleAddLocalHuman = () => {
    if (!roomData || roomData.lobbyPlayers.length >= 6) return;
    const usedTokens = new Set(roomData.lobbyPlayers.map((p) => p.token));
    const token = TOKENS.find((t) => !usedTokens.has(t.id))?.id || 'ship';
    const count = roomData.lobbyPlayers.filter((p) => !p.isAI).length + 1;
    const newHuman = {
      id: 'local_p_' + Math.random().toString(36).slice(2, 7),
      name: `Player ${count}`,
      token,
      ready: true,
      isHost: false,
      isAI: false,
    };
    updateLobbyRoster([...roomData.lobbyPlayers, newHuman]);
  };

  const handleRemoveLobbyPlayer = (pid) => {
    if (!roomData) return;
    updateLobbyRoster(roomData.lobbyPlayers.filter((p) => p.id !== pid));
  };

  const handleStartMatch = async () => {
    if (!roomData || roomData.lobbyPlayers.length < 2) return;
    const initial = createInitialGameState(roomData.lobbyPlayers);
    sfx.play('cash');
    if (mode === 'SOLO') {
      setLocalGame(initial);
      setScreen('GAME');
    } else {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'rooms', roomCode), {
        gameState: initial,
      });
      setScreen('GAME');
    }
  };

  const handleLeaveGame = () => {
    sessionStorage.removeItem('mr_active_room');
    setRoomData(null);
    setLocalGame(null);
    setScreen('HOME');
  };

  // ============================================================================
  // CORE MONOPOLY RULES ENGINE
  // ============================================================================
  const addLog = (state, text, type = 'info') => {
    state.logs = [
      { id: Date.now() + Math.random(), text, type, ts: Date.now() },
      ...(state.logs || []).slice(0, 49),
    ];
  };

  const sendPlayerToJail = (state, player) => {
    player.position = 10;
    player.inJail = true;
    player.jailTurns = 0;
    state.doublesCount = 0;
    state.hasRolledThisTurn = true;
    state.turnPhase = 'POST_ROLL';
    addLog(state, `🚔 ${player.name} was sent directly to Jail!`, 'danger');
  };

  const initiateDebtOrPay = (state, payer, creditorId, amount, reason) => {
    if (amount <= 0) return true;
    if (payer.cash >= amount) {
      payer.cash -= amount;
      if (creditorId) {
        const creditor = state.players.find((p) => p.id === creditorId);
        if (creditor) creditor.cash += amount;
      }
      addLog(state, `💸 ${payer.name} paid $${amount} (${reason}).`, 'money');
      return true;
    } else {
      state.debt = {
        payerId: payer.id,
        creditorId: creditorId || null,
        amount,
        reason,
      };
      state.turnPhase = 'DEBT_RESOLUTION';
      addLog(state, `⚠️ ${payer.name} owes $${amount} (${reason}) and must raise funds!`, 'danger');
      return false;
    }
  };

  const resolveLandingSpace = (state, player, diceTotal, rentMultiplier = 1) => {
    const space = BOARD_SPACES[player.position];
    state.pendingRentMultiplier = 1;

    if (space.type === 'go' || space.type === 'jail' || space.type === 'freeparking') {
      state.turnPhase = 'POST_ROLL';
      return;
    }

    if (space.type === 'gotojail') {
      sendPlayerToJail(state, player);
      return;
    }

    if (space.type === 'tax') {
      const paid = initiateDebtOrPay(state, player, null, space.amount, space.name);
      if (paid) state.turnPhase = 'POST_ROLL';
      return;
    }

    if (space.type === 'chance' || space.type === 'chest') {
      const isChance = space.type === 'chance';
      const deckKey = isChance ? 'chanceDeck' : 'chestDeck';
      const catalog = isChance ? CHANCE_CARDS : CHEST_CARDS;
      let deck = state[deckKey] || [];
      if (deck.length === 0) deck = shuffleArray(catalog.map((c) => c.id));
      const cardId = deck[0];
      state[deckKey] = [...deck.slice(1), cardId];
      const card = catalog.find((c) => c.id === cardId);

      sfx.play('card');
      state.activeCard = { deck: isChance ? 'Chance' : 'Community Chest', ...card, playerId: player.id };
      state.turnPhase = 'CARD_REVEAL';
      addLog(state, `🃏 ${player.name} drew ${isChance ? 'Chance' : 'Community Chest'}: "${card.text}"`, 'card');
      return;
    }

    if (['property', 'railroad', 'utility'].includes(space.type)) {
      const prop = state.properties[space.id];
      if (!prop || !prop.ownerId) {
        state.pendingBuySpace = space.id;
        state.turnPhase = 'BUY_DECISION';
        return;
      }
      if (prop.ownerId === player.id) {
        state.turnPhase = 'POST_ROLL';
        return;
      }
      if (prop.mortgaged) {
        addLog(state, `${space.name} is mortgaged — no rent due.`, 'info');
        state.turnPhase = 'POST_ROLL';
        return;
      }
      const owner = state.players.find((p) => p.id === prop.ownerId);
      const rent = calculateRent(space.id, state.properties, diceTotal, rentMultiplier);
      const paid = initiateDebtOrPay(
        state,
        player,
        owner.id,
        rent,
        `Rent at ${space.name} to ${owner.name}`
      );
      if (paid) state.turnPhase = 'POST_ROLL';
    }
  };

  const handleRollDice = () => {
    commitGameState((state) => {
      const player = state.players[state.currentTurnIndex];
      if (!player || state.turnPhase !== 'PRE_ROLL') return state;

      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const total = d1 + d2;
      const isDoubles = d1 === d2;

      state.dice = [d1, d2];
      state.diceRollId = (state.diceRollId || 0) + 1;
      addLog(state, `🎲 ${player.name} rolled ${d1} + ${d2} = ${total}${isDoubles ? ' (DOUBLES!)' : ''}.`, 'roll');

      // Handle Jail Roll
      if (player.inJail) {
        if (isDoubles) {
          player.inJail = false;
          player.jailTurns = 0;
          state.doublesCount = 0;
          state.hasRolledThisTurn = true; // Official rule: no bonus roll after rolling doubles out of jail
          addLog(state, `🔓 ${player.name} rolled doubles and escaped Jail!`, 'success');
          const oldPos = player.position;
          player.position = (oldPos + total) % 40;
          resolveLandingSpace(state, player, total, 1);
        } else {
          player.jailTurns += 1;
          if (player.jailTurns >= 3) {
            player.inJail = false;
            player.jailTurns = 0;
            state.hasRolledThisTurn = true;
            addLog(state, `⚖️ 3rd failed roll in Jail — ${player.name} must pay $50 bail and move ${total} spaces.`, 'money');
            const oldPos = player.position;
            player.position = (oldPos + total) % 40;
            const paid = initiateDebtOrPay(state, player, null, 50, 'Mandatory Jail Bail');
            if (paid) {
              resolveLandingSpace(state, player, total, 1);
            }
          } else {
            state.hasRolledThisTurn = true;
            state.turnPhase = 'POST_ROLL';
            addLog(state, `🔒 ${player.name} remains in Jail (Attempt ${player.jailTurns}/3).`, 'info');
          }
        }
        return state;
      }

      // Normal Roll
      if (isDoubles) {
        state.doublesCount += 1;
        if (state.doublesCount >= 3) {
          addLog(state, `🚨 Speeding! ${player.name} rolled 3 consecutive doubles!`, 'danger');
          sendPlayerToJail(state, player);
          return state;
        }
        state.hasRolledThisTurn = false; // Gets another roll after resolving turn
      } else {
        state.doublesCount = 0;
        state.hasRolledThisTurn = true;
      }

      const oldPos = player.position;
      const newPos = (oldPos + total) % 40;
      if (oldPos + total >= 40) {
        player.cash += 200;
        addLog(state, `💵 ${player.name} passed GO and collected $200!`, 'money');
      }
      player.position = newPos;
      resolveLandingSpace(state, player, total, 1);
      return state;
    });
  };

  const handlePayJailBail = () => {
    commitGameState((state) => {
      const player = state.players[state.currentTurnIndex];
      if (!player || !player.inJail || state.turnPhase !== 'PRE_ROLL' || player.cash < 50) return state;
      player.cash -= 50;
      player.inJail = false;
      player.jailTurns = 0;
      addLog(state, `💰 ${player.name} paid $50 bail to leave Jail.`, 'money');
      return state;
    });
  };

  const handleUseGoojfCard = () => {
    commitGameState((state) => {
      const player = state.players[state.currentTurnIndex];
      if (!player || !player.inJail || state.turnPhase !== 'PRE_ROLL' || (player.goojfCards || 0) <= 0) return state;
      player.goojfCards -= 1;
      player.inJail = false;
      player.jailTurns = 0;
      addLog(state, `🎟️ ${player.name} used a Get Out of Jail Free card!`, 'success');
      return state;
    });
  };

  const handleBuyProperty = () => {
    commitGameState((state) => {
      const player = state.players[state.currentTurnIndex];
      const spaceId = state.pendingBuySpace;
      const space = BOARD_SPACES[spaceId];
      if (!player || !space || player.cash < space.price) return state;

      player.cash -= space.price;
      state.properties[spaceId] = { ownerId: player.id, houses: 0, mortgaged: false };
      state.pendingBuySpace = null;
      state.turnPhase = 'POST_ROLL';
      sfx.play('cash');
      addLog(state, `🏠 ${player.name} bought ${space.name} for $${space.price}!`, 'success');
      return state;
    });
  };

  const handleDeclineBuyStartAuction = () => {
    commitGameState((state) => {
      const spaceId = state.pendingBuySpace;
      const space = BOARD_SPACES[spaceId];
      if (!space) return state;

      const activeBidders = state.players.filter((p) => !p.bankrupt).map((p) => p.id);
      state.pendingBuySpace = null;
      state.turnPhase = 'AUCTION';
      state.auction = {
        spaceId,
        currentBid: 10,
        highestBidderId: null,
        passedIds: [],
        activeBidders,
      };
      sfx.play('gavel');
      addLog(state, `🔨 Bank Auction started for ${space.name} at $10!`, 'info');
      return state;
    });
  };

  const handleAuctionBid = (bidderId, amount) => {
    commitGameState((state) => {
      const auc = state.auction;
      if (!auc || state.turnPhase !== 'AUCTION') return state;
      const bidder = state.players.find((p) => p.id === bidderId);
      if (!bidder || bidder.bankrupt || auc.passedIds.includes(bidderId)) return state;
      const minNext = auc.highestBidderId ? auc.currentBid + 1 : 10;
      if (amount < minNext || bidder.cash < amount) return state;

      auc.currentBid = amount;
      auc.highestBidderId = bidderId;
      sfx.play('gavel');
      addLog(state, `🔨 ${bidder.name} bid $${amount} on ${BOARD_SPACES[auc.spaceId].name}.`, 'info');

      // Check if all other players have passed
      const remaining = auc.activeBidders.filter((id) => !auc.passedIds.includes(id));
      if (remaining.length === 1 && auc.highestBidderId === remaining[0]) {
        finalizeAuction(state);
      }
      return state;
    });
  };

  const handleAuctionPass = (bidderId) => {
    commitGameState((state) => {
      const auc = state.auction;
      if (!auc || state.turnPhase !== 'AUCTION') return state;
      if (auc.passedIds.includes(bidderId)) return state;
      auc.passedIds.push(bidderId);

      const remaining = auc.activeBidders.filter((id) => !auc.passedIds.includes(id));
      if (remaining.length === 0) {
        addLog(state, `🔨 Everyone passed on ${BOARD_SPACES[auc.spaceId].name}. Remains unowned.`, 'info');
        state.auction = null;
        state.turnPhase = 'POST_ROLL';
      } else if (remaining.length === 1 && auc.highestBidderId === remaining[0]) {
        finalizeAuction(state);
      }
      return state;
    });
  };

  const finalizeAuction = (state) => {
    const auc = state.auction;
    const winner = state.players.find((p) => p.id === auc.highestBidderId);
    const space = BOARD_SPACES[auc.spaceId];
    if (winner && space) {
      winner.cash -= auc.currentBid;
      state.properties[auc.spaceId] = { ownerId: winner.id, houses: 0, mortgaged: false };
      sfx.play('cash');
      addLog(state, `🏆 SOLD! ${winner.name} won ${space.name} at auction for $${auc.currentBid}!`, 'success');
    }
    state.auction = null;
    state.turnPhase = 'POST_ROLL';
  };

  const handleResolveCard = () => {
    commitGameState((state) => {
      const card = state.activeCard;
      if (!card || state.turnPhase !== 'CARD_REVEAL') return state;
      const player = state.players.find((p) => p.id === card.playerId);
      state.activeCard = null;
      if (!player) {
        state.turnPhase = 'POST_ROLL';
        return state;
      }

      const diceTotal = (state.dice?.[0] || 3) + (state.dice?.[1] || 4);

      if (card.action === 'collect') {
        player.cash += card.amount;
        state.turnPhase = 'POST_ROLL';
      } else if (card.action === 'pay') {
        const paid = initiateDebtOrPay(state, player, null, card.amount, card.deck);
        if (paid) state.turnPhase = 'POST_ROLL';
      } else if (card.action === 'goojf') {
        player.goojfCards = (player.goojfCards || 0) + 1;
        state.turnPhase = 'POST_ROLL';
      } else if (card.action === 'jail') {
        sendPlayerToJail(state, player);
      } else if (card.action === 'move') {
        const oldPos = player.position;
        if (card.target < oldPos || card.target === 0) {
          player.cash += 200;
          addLog(state, `💵 ${player.name} passed GO and collected $200!`, 'money');
        }
        player.position = card.target;
        resolveLandingSpace(state, player, diceTotal, 1);
      } else if (card.action === 'back') {
        player.position = (player.position - card.steps + 40) % 40;
        resolveLandingSpace(state, player, diceTotal, 1);
      } else if (card.action === 'nearest_rr') {
        const rrs = [5, 15, 25, 35];
        const nextRR = rrs.find((r) => r > player.position) ?? 5;
        if (nextRR < player.position) {
          player.cash += 200;
          addLog(state, `💵 ${player.name} passed GO and collected $200!`, 'money');
        }
        player.position = nextRR;
        resolveLandingSpace(state, player, diceTotal, 2);
      } else if (card.action === 'nearest_util') {
        const utils = [12, 28];
        const nextUtil = utils.find((u) => u > player.position) ?? 12;
        if (nextUtil < player.position) {
          player.cash += 200;
          addLog(state, `💵 ${player.name} passed GO and collected $200!`, 'money');
        }
        player.position = nextUtil;
        const freshRoll = (Math.floor(Math.random() * 6) + 1) + (Math.floor(Math.random() * 6) + 1);
        resolveLandingSpace(state, player, freshRoll, 10);
      } else if (card.action === 'repairs') {
        let totalCost = 0;
        Object.entries(state.properties || {}).forEach(([, prop]) => {
          if (prop.ownerId === player.id) {
            if (prop.houses === 5) totalCost += card.hotel;
            else if (prop.houses > 0) totalCost += prop.houses * card.house;
          }
        });
        if (totalCost === 0) {
          addLog(state, `${player.name} owns no buildings — $0 repairs.`, 'info');
          state.turnPhase = 'POST_ROLL';
        } else {
          const paid = initiateDebtOrPay(state, player, null, totalCost, 'Property Repairs');
          if (paid) state.turnPhase = 'POST_ROLL';
        }
      } else if (card.action === 'pay_each') {
        const others = state.players.filter((p) => p.id !== player.id && !p.bankrupt);
        const totalDue = others.length * card.amount;
        if (player.cash >= totalDue) {
          player.cash -= totalDue;
          others.forEach((o) => (o.cash += card.amount));
          addLog(state, `💸 ${player.name} paid $${card.amount} to each player ($${totalDue} total).`, 'money');
          state.turnPhase = 'POST_ROLL';
        } else {
          // Simplify multi-creditor debt into Bank resolution then distribute
          initiateDebtOrPay(state, player, null, totalDue, 'Chairman of the Board Payout');
        }
      } else if (card.action === 'collect_each') {
        const others = state.players.filter((p) => p.id !== player.id && !p.bankrupt);
        let collected = 0;
        others.forEach((o) => {
          const pay = Math.min(o.cash, card.amount);
          o.cash -= pay;
          collected += pay;
        });
        player.cash += collected;
        addLog(state, `🎂 ${player.name} collected $${collected} in birthday gifts!`, 'money');
        state.turnPhase = 'POST_ROLL';
      }
      return state;
    });
  };

  const handlePropertyAction = (actionType, spaceId, actorId = myPlayerId) => {
    commitGameState((state) => {
      const player = state.players.find((p) => p.id === actorId);
      const space = BOARD_SPACES[spaceId];
      const prop = state.properties?.[spaceId];
      if (!player || !space || !prop || prop.ownerId !== actorId) return state;

      if (actionType === 'BUILD') {
        const check = canBuildOnSpace(spaceId, actorId, state.properties, player.cash);
        if (!check.ok) return state;
        player.cash -= space.houseCost;
        prop.houses = (prop.houses || 0) + 1;
        sfx.play('cash');
        addLog(
          state,
          `🏗️ ${player.name} built ${prop.houses === 5 ? 'a HOTEL' : `House #${prop.houses}`} on ${space.name}.`,
          'success'
        );
      } else if (actionType === 'SELL_BUILDING') {
        const check = canSellBuildingOnSpace(spaceId, actorId, state.properties);
        if (!check.ok) return state;
        const refund = Math.floor(space.houseCost / 2);
        player.cash += refund;
        prop.houses -= 1;
        sfx.play('cash');
        addLog(state, `💰 ${player.name} sold a building on ${space.name} for $${refund}.`, 'money');
      } else if (actionType === 'MORTGAGE') {
        const check = canMortgageSpace(spaceId, actorId, state.properties);
        if (!check.ok) return state;
        prop.mortgaged = true;
        player.cash += space.mortgage;
        sfx.play('cash');
        addLog(state, `📜 ${player.name} mortgaged ${space.name} for $${space.mortgage}.`, 'money');
      } else if (actionType === 'UNMORTGAGE') {
        const cost = Math.ceil(space.mortgage * 1.1);
        if (!prop.mortgaged || player.cash < cost) return state;
        prop.mortgaged = false;
        player.cash -= cost;
        sfx.play('cash');
        addLog(state, `🔓 ${player.name} unmortgaged ${space.name} for $${cost}.`, 'success');
      }
      return state;
    });
  };

  const handlePayDebt = () => {
    commitGameState((state) => {
      const debt = state.debt;
      if (!debt) return state;
      const payer = state.players.find((p) => p.id === debt.payerId);
      if (!payer || payer.cash < debt.amount) return state;

      payer.cash -= debt.amount;
      if (debt.creditorId) {
        const creditor = state.players.find((p) => p.id === debt.creditorId);
        if (creditor) creditor.cash += debt.amount;
      }
      sfx.play('cash');
      addLog(state, `✅ ${payer.name} settled their $${debt.amount} debt (${debt.reason}).`, 'success');
      state.debt = null;
      state.turnPhase = 'POST_ROLL';
      return state;
    });
  };

  const handleDeclareBankruptcy = () => {
    commitGameState((state) => {
      const debt = state.debt;
      if (!debt) return state;
      const payer = state.players.find((p) => p.id === debt.payerId);
      if (!payer) return state;

      const creditor = debt.creditorId
        ? state.players.find((p) => p.id === debt.creditorId)
        : null;

      // Liquidate any remaining buildings at 50% first
      let liquidatedCash = payer.cash;
      Object.entries(state.properties || {}).forEach(([idStr, prop]) => {
        if (prop.ownerId === payer.id) {
          const sp = BOARD_SPACES[Number(idStr)];
          if ((prop.houses || 0) > 0) {
            liquidatedCash += prop.houses * Math.floor(sp.houseCost / 2);
            prop.houses = 0;
          }
          if (creditor) {
            prop.ownerId = creditor.id;
            if (prop.mortgaged) {
              state.pendingMortgagedTransfers = [
                ...(state.pendingMortgagedTransfers || []),
                { spaceId: Number(idStr), newOwnerId: creditor.id },
              ];
            }
          } else {
            delete state.properties[idStr];
          }
        }
      });

      if (creditor) {
        creditor.cash += liquidatedCash;
        creditor.goojfCards = (creditor.goojfCards || 0) + (payer.goojfCards || 0);
        addLog(
          state,
          `💀 ${payer.name} went BANKRUPT to ${creditor.name}! All assets transferred.`,
          'danger'
        );
      } else {
        addLog(
          state,
          `💀 ${payer.name} went BANKRUPT to the Bank! All properties returned to the Bank.`,
          'danger'
        );
      }

      payer.cash = 0;
      payer.goojfCards = 0;
      payer.bankrupt = true;
      state.debt = null;

      // Check victory condition
      const survivors = state.players.filter((p) => !p.bankrupt);
      if (survivors.length <= 1) {
        state.winnerId = survivors[0]?.id || null;
        state.turnPhase = 'GAME_OVER';
        sfx.play('win');
        addLog(state, `👑 ${survivors[0]?.name} is the MONOPOLY CHAMPION!`, 'success');
        return state;
      }

      // Advance turn to next active player
      advanceToNextPlayer(state);
      return state;
    });
  };

  const advanceToNextPlayer = (state) => {
    const total = state.players.length;
    let nextIdx = (state.currentTurnIndex + 1) % total;
    let guard = 0;
    while (state.players[nextIdx].bankrupt && guard < total) {
      nextIdx = (nextIdx + 1) % total;
      guard++;
    }
    state.currentTurnIndex = nextIdx;
    state.doublesCount = 0;
    state.hasRolledThisTurn = false;
    state.turnPhase = 'PRE_ROLL';
    addLog(state, `➡️ It is now ${state.players[nextIdx].name}'s turn.`, 'info');
  };

  const handleEndTurn = () => {
    commitGameState((state) => {
      if (state.turnPhase !== 'POST_ROLL') return state;
      // If player rolled doubles and didn't go to jail, they roll again
      if (state.doublesCount > 0 && !state.hasRolledThisTurn) {
        state.turnPhase = 'PRE_ROLL';
        addLog(state, `🎲 ${state.players[state.currentTurnIndex].name} rolled doubles — roll again!`, 'roll');
        return state;
      }
      advanceToNextPlayer(state);
      return state;
    });
  };

  // Trade Handlers
  const handleProposeTrade = (offer) => {
    commitGameState((state) => {
      state.tradeOffer = { ...offer, status: 'PENDING', id: Date.now() };
      const fromP = state.players.find((p) => p.id === offer.fromId);
      const toP = state.players.find((p) => p.id === offer.toId);
      addLog(state, `🤝 ${fromP?.name} proposed a trade to ${toP?.name}.`, 'info');
      return state;
    });
  };

  const handleRespondTrade = (accept) => {
    commitGameState((state) => {
      const offer = state.tradeOffer;
      if (!offer) return state;
      const fromP = state.players.find((p) => p.id === offer.fromId);
      const toP = state.players.find((p) => p.id === offer.toId);
      state.tradeOffer = null;

      if (!accept || !fromP || !toP) {
        addLog(state, `❌ ${toP?.name} declined the trade offer.`, 'info');
        return state;
      }

      if (fromP.cash < offer.offerCash || toP.cash < offer.requestCash) {
        addLog(state, `⚠️ Trade cancelled due to insufficient funds.`, 'danger');
        return state;
      }

      fromP.cash = fromP.cash - offer.offerCash + offer.requestCash;
      toP.cash = toP.cash - offer.requestCash + offer.offerCash;

      fromP.goojfCards = (fromP.goojfCards || 0) - (offer.offerGoojf || 0) + (offer.requestGoojf || 0);
      toP.goojfCards = (toP.goojfCards || 0) - (offer.requestGoojf || 0) + (offer.offerGoojf || 0);

      const transfers = [];
      (offer.offerProps || []).forEach((id) => {
        if (state.properties[id]) {
          state.properties[id].ownerId = toP.id;
          if (state.properties[id].mortgaged) {
            transfers.push({ spaceId: id, newOwnerId: toP.id });
          }
        }
      });
      (offer.requestProps || []).forEach((id) => {
        if (state.properties[id]) {
          state.properties[id].ownerId = fromP.id;
          if (state.properties[id].mortgaged) {
            transfers.push({ spaceId: id, newOwnerId: fromP.id });
          }
        }
      });

      if (transfers.length > 0) {
        state.pendingMortgagedTransfers = [...(state.pendingMortgagedTransfers || []), ...transfers];
      }

      sfx.play('cash');
      addLog(state, `🤝 Trade completed between ${fromP.name} and ${toP.name}!`, 'success');
      return state;
    });
  };

  const handleResolveMortgagedTransfer = (unmortgageNow) => {
    commitGameState((state) => {
      const queue = state.pendingMortgagedTransfers || [];
      if (queue.length === 0) return state;
      const item = queue[0];
      const player = state.players.find((p) => p.id === item.newOwnerId);
      const space = BOARD_SPACES[item.spaceId];
      const prop = state.properties?.[item.spaceId];

      if (player && space && prop) {
        const fee10 = Math.ceil(space.mortgage * 0.1);
        const fullUnmortgage = Math.ceil(space.mortgage * 1.1);
        if (unmortgageNow && player.cash >= fullUnmortgage) {
          player.cash -= fullUnmortgage;
          prop.mortgaged = false;
          addLog(state, `🔓 ${player.name} paid $${fullUnmortgage} to immediately unmortgage ${space.name}.`, 'success');
        } else {
          const pay = Math.min(player.cash, fee10);
          player.cash -= pay;
          addLog(state, `📜 ${player.name} paid $${pay} (10% transfer tax) to keep ${space.name} mortgaged.`, 'money');
        }
      }
      state.pendingMortgagedTransfers = queue.slice(1);
      return state;
    });
  };

  // Chat & Emotes
  const handleSendChat = (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    commitGameState((state) => {
      const sender = state.players.find((p) => p.id === myPlayerId);
      state.chat = [
        ...(state.chat || []).slice(-39),
        { id: Date.now(), sender: sender?.name || 'Player', text, ts: Date.now() },
      ];
      return state;
    });
  };

  const handleSendEmote = (emoji) => {
    commitGameState((state) => {
      const sender = state.players.find((p) => p.id === myPlayerId);
      state.emotes = [
        ...(state.emotes || []).slice(-6),
        { id: Date.now() + Math.random(), sender: sender?.name || 'Player', emoji, ts: Date.now() },
      ];
      return state;
    });
  };

  // ============================================================================
  // SMART AI OPPONENT CONTROLLER (Host executes AI turns in Online & Solo)
  // ============================================================================
  useEffect(() => {
    if (!gameState || gameState.status !== 'playing' || gameState.turnPhase === 'GAME_OVER') return;
    const isHost = mode === 'SOLO' || roomData?.hostId === sessionId;
    if (!isHost) return;

    if (aiTimerRef.current) clearTimeout(aiTimerRef.current);

    aiTimerRef.current = setTimeout(() => {
      const activePlayer = gameState.players[gameState.currentTurnIndex];

      // 1. AI Auction Bidding
      if (gameState.turnPhase === 'AUCTION' && gameState.auction) {
        const auc = gameState.auction;
        const space = BOARD_SPACES[auc.spaceId];
        const aiBidder = gameState.players.find(
          (p) => p.isAI && !p.bankrupt && !auc.passedIds.includes(p.id) && auc.highestBidderId !== p.id
        );
        if (aiBidder) {
          const maxWilling = Math.min(aiBidder.cash - 120, Math.floor(space.price * 1.15));
          const nextBid = auc.highestBidderId ? auc.currentBid + 10 : 10;
          if (nextBid <= maxWilling) {
            handleAuctionBid(aiBidder.id, nextBid);
          } else {
            handleAuctionPass(aiBidder.id);
          }
          return;
        }
      }

      // 2. AI Incoming Trade Response
      if (gameState.tradeOffer && gameState.tradeOffer.status === 'PENDING') {
        const target = gameState.players.find((p) => p.id === gameState.tradeOffer.toId);
        if (target?.isAI) {
          const offerVal =
            gameState.tradeOffer.offerCash +
            (gameState.tradeOffer.offerProps || []).reduce((s, id) => s + BOARD_SPACES[id].price, 0);
          const reqVal =
            gameState.tradeOffer.requestCash +
            (gameState.tradeOffer.requestProps || []).reduce((s, id) => s + BOARD_SPACES[id].price, 0);
          handleRespondTrade(offerVal >= reqVal * 0.95);
          return;
        }
      }

      // 3. AI Mortgaged Transfer Resolution
      if ((gameState.pendingMortgagedTransfers || []).length > 0) {
        const item = gameState.pendingMortgagedTransfers[0];
        const p = gameState.players.find((pl) => pl.id === item.newOwnerId);
        if (p?.isAI) {
          const cost = Math.ceil(BOARD_SPACES[item.spaceId].mortgage * 1.1);
          handleResolveMortgagedTransfer(p.cash > cost + 250);
          return;
        }
      }

      if (!activePlayer || !activePlayer.isAI) return;

      // 4. AI Active Turn Actions
      if (gameState.turnPhase === 'PRE_ROLL') {
        if (activePlayer.inJail) {
          if ((activePlayer.goojfCards || 0) > 0) {
            handleUseGoojfCard();
            return;
          }
          if (activePlayer.cash > 350 && activePlayer.jailTurns >= 1) {
            handlePayJailBail();
            return;
          }
        }
        handleRollDice();
      } else if (gameState.turnPhase === 'BUY_DECISION') {
        const space = BOARD_SPACES[gameState.pendingBuySpace];
        if (space && activePlayer.cash >= space.price + 100) {
          handleBuyProperty();
        } else {
          handleDeclineBuyStartAuction();
        }
      } else if (gameState.turnPhase === 'CARD_REVEAL') {
        handleResolveCard();
      } else if (gameState.turnPhase === 'DEBT_RESOLUTION' && gameState.debt) {
        if (activePlayer.cash >= gameState.debt.amount) {
          handlePayDebt();
        } else {
          // Try mortgaging an unbuilt property first
          const ownedIds = Object.keys(gameState.properties || {})
            .map(Number)
            .filter((id) => gameState.properties[id].ownerId === activePlayer.id);
          const mortTarget = ownedIds.find((id) => canMortgageSpace(id, activePlayer.id, gameState.properties).ok);
          if (mortTarget !== undefined) {
            handlePropertyAction('MORTGAGE', mortTarget, activePlayer.id);
            return;
          }
          const sellTarget = ownedIds.find((id) => canSellBuildingOnSpace(id, activePlayer.id, gameState.properties).ok);
          if (sellTarget !== undefined) {
            handlePropertyAction('SELL_BUILDING', sellTarget, activePlayer.id);
            return;
          }
          handleDeclareBankruptcy();
        }
      } else if (gameState.turnPhase === 'POST_ROLL') {
        // AI opportunistic building when cash > $450
        if (activePlayer.cash > 450) {
          const buildable = Object.keys(gameState.properties || {})
            .map(Number)
            .find((id) => canBuildOnSpace(id, activePlayer.id, gameState.properties, activePlayer.cash - 250).ok);
          if (buildable !== undefined) {
            handlePropertyAction('BUILD', buildable, activePlayer.id);
            return;
          }
        }
        handleEndTurn();
      }
    }, 850);

    return () => {
      if (aiTimerRef.current) clearTimeout(aiTimerRef.current);
    };
  }, [gameState, mode, roomData, sessionId]);

  // ============================================================================
  // RENDER: LANDING SCREEN
  // ============================================================================
  if (screen === 'HOME') {
    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#0f2e24_0%,_#091310_55%,_#050908_100%)] text-slate-100 flex flex-col justify-between p-4 sm:p-8 font-sans">
        <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-950/80 border border-emerald-300/30 text-2xl">
              🎩
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-white via-emerald-100 to-amber-200 bg-clip-text text-transparent">
                MONOPOLY ROYALE Ken X Kasy
              </h1>
              <p className="text-[11px] uppercase tracking-[0.22em] text-emerald-400/80 font-semibold">
                Luxury Multiplayer Edition
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowRulesModal(true)}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              Official Rules
            </button>
            <button
              onClick={() => setMuted(!muted)}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          </div>
        </header>

        <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero & Customization */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <Wifi className="w-3.5 h-3.5" />
              LAN Wi-Fi & Online Real-Time Sync • 2–6 Players
            </div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              Build Your Empire.{' '}
              <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-emerald-400 bg-clip-text text-transparent">
                Bankrupt Your Rivals.
              </span>
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Play authentic official-rules Monopoly across devices over Wi-Fi or the Internet with live auctions, real-time trading, even building rules, and smart AI challengers.
            </p>

            {/* Player Identity Card */}
            <div className="bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4 shadow-2xl">
              <div>
                <label className="text-xs uppercase tracking-wider text-slate-400 font-bold block mb-1.5">
                  Your Tycoon Name
                </label>
                <input
                  type="text"
                  maxLength={18}
                  placeholder="Enter your display name..."
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full bg-slate-950/90 border border-white/15 focus:border-emerald-400 rounded-xl px-4 py-3 text-sm font-bold text-white outline-none transition"
                />
              </div>

              <div>
                <label className="text-xs uppercase tracking-wider text-slate-400 font-bold block mb-2">
                  Choose Your Token
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {TOKENS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedToken(t.id)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition ${
                        selectedToken === t.id
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-lg shadow-emerald-950/50 scale-[1.03]'
                          : 'bg-slate-950/60 border-white/5 hover:border-white/20 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span className="text-2xl">{t.emoji}</span>
                      <span className="text-[10px] font-bold truncate w-full text-center">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Mode Cards */}
          <div className="lg:col-span-6 space-y-4">
            {lobbyError && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                {lobbyError}
              </div>
            )}

            {/* Create Online Room */}
            <div className="bg-gradient-to-br from-emerald-900/50 to-slate-900/90 border border-emerald-400/30 rounded-2xl p-6 shadow-xl hover:border-emerald-400/60 transition">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">Multiplayer Host</div>
                  <h3 className="text-xl font-black mt-0.5">Create Online Room</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Generate a 6-character Room Code for friends on LAN Wi-Fi or anywhere online.
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6 text-emerald-300" />
                </div>
              </div>
              <button
                onClick={handleCreateOnlineRoom}
                className="mt-4 w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-950/60 flex items-center justify-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                Host New Match
              </button>
            </div>

            {/* Join Room */}
            <div className="bg-slate-900/85 border border-white/10 rounded-2xl p-6 shadow-xl">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-400">Join Friends</div>
              <h3 className="text-xl font-black mt-0.5">Join with Room Code</h3>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="E.G. ROYALE"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  className="flex-1 bg-slate-950 border border-white/15 focus:border-amber-400 rounded-xl px-4 py-3 text-base font-black tracking-[0.25em] uppercase text-amber-300 outline-none"
                />
                <button
                  onClick={handleJoinOnlineRoom}
                  className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
                >
                  Join
                </button>
              </div>
            </div>

            {/* Quick Solo / Pass & Play */}
            <div className="bg-slate-900/85 border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-400">Instant Offline / Local</div>
                <h3 className="text-lg font-black mt-0.5">Solo vs Smart AI / Pass & Play</h3>
                <p className="text-xs text-slate-400 mt-0.5">Customize up to 6 AI bots or local seats on one device.</p>
              </div>
              <button
                onClick={handleStartSoloSetup}
                className="px-5 py-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-black text-sm flex items-center justify-center gap-2 shrink-0 transition"
              >
                <Cpu className="w-4 h-4" />
                Setup Match
              </button>
            </div>
          </div>
        </main>

        <footer className="max-w-6xl w-full mx-auto text-center text-xs text-slate-500">
          Official US Monopoly Rules • 32 Houses & 12 Hotels Supply • Real-Time Auctions & Trading
        </footer>

        {showRulesModal && <OfficialRulesModal onClose={() => setShowRulesModal(false)} />}
      </div>
    );
  }

  // ============================================================================
  // RENDER: LOBBY SCREEN
  // ============================================================================
  if (screen === 'LOBBY' && roomData) {
    const roster = roomData.lobbyPlayers || [];
    const isHost = mode === 'SOLO' || roomData.hostId === sessionId;
    const meInLobby = roster.find((p) => p.id === sessionId);
    const allReady = roster.length >= 2 && roster.every((p) => p.ready || p.isHost || p.isAI);
    const takenTokens = new Set(roster.filter((p) => p.id !== sessionId).map((p) => p.token));

    const copyRoomInvite = () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?room=${roomData.code}`;
      navigator.clipboard?.writeText(mode === 'ONLINE' ? `${roomData.code} (${shareUrl})` : roomData.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    };

    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#0f2e24_0%,_#091310_55%,_#050908_100%)] text-slate-100 p-4 sm:p-8 flex flex-col justify-center">
        <div className="max-w-4xl w-full mx-auto bg-slate-900/90 backdrop-blur-xl border border-emerald-500/25 rounded-3xl shadow-2xl overflow-hidden">
          <div className="p-6 bg-gradient-to-r from-emerald-950/90 to-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-extrabold">
                {mode === 'ONLINE' ? 'Online Multiplayer Lobby' : 'Local / AI Match Lobby'}
              </span>
              <h2 className="text-2xl font-black mt-0.5">Waiting for Tycoons ({roster.length}/6)</h2>
            </div>

            <div className="flex items-center gap-3">
              {mode === 'ONLINE' && (
                <button
                  onClick={copyRoomInvite}
                  className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 flex items-center gap-2.5 transition"
                >
                  <div>
                    <div className="text-[10px] uppercase text-amber-300/80 font-bold text-left">Room Code</div>
                    <div className="text-lg font-black tracking-[0.2em] text-amber-300 leading-none">{roomData.code}</div>
                  </div>
                  {copiedCode ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5 text-amber-300" />}
                </button>
              )}
              <button
                onClick={handleLeaveGame}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-300 transition"
                title="Leave Lobby"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Roster List */}
            <div className="md:col-span-7 space-y-2.5">
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-2">Players in Room</div>
              {roster.map((p) => {
                const tok = TOKENS.find((t) => t.id === p.token) || TOKENS[0];
                return (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${tok.bg} flex items-center justify-center text-2xl shadow-md`}>
                        {tok.emoji}
                      </div>
                      <div>
                        <div className="font-black text-sm flex items-center gap-2">
                          <span>{p.name}</span>
                          {p.isHost && (
                            <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                              HOST
                            </span>
                          )}
                          {p.isAI && (
                            <span className="px-2 py-0.5 text-[10px] rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                              AI BOT
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">{tok.name}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {p.ready || p.isHost || p.isAI ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                          Ready
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold">
                          Choosing...
                        </span>
                      )}
                      {isHost && p.id !== sessionId && (
                        <button
                          onClick={() => handleRemoveLobbyPlayer(p.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {isHost && roster.length < 6 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={handleAddBot}
                    className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    + Add Smart AI Bot
                  </button>
                  {mode === 'SOLO' && (
                    <button
                      onClick={handleAddLocalHuman}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      + Add Pass & Play Human
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Token Picker & Start Controls */}
            <div className="md:col-span-5 flex flex-col justify-between bg-slate-950/60 border border-white/10 rounded-2xl p-4 space-y-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-2.5">Select Your Token</div>
                <div className="grid grid-cols-4 gap-2">
                  {TOKENS.map((t) => {
                    const isTaken = takenTokens.has(t.id);
                    const isMine = meInLobby?.token === t.id;
                    return (
                      <button
                        key={t.id}
                        disabled={isTaken}
                        onClick={() => handleSelectLobbyToken(t.id)}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition ${
                          isMine
                            ? 'bg-emerald-500/25 border-emerald-400 scale-105'
                            : isTaken
                            ? 'opacity-25 cursor-not-allowed border-white/5'
                            : 'bg-slate-900 border-white/10 hover:border-white/30'
                        }`}
                      >
                        <span className="text-xl">{t.emoji}</span>
                        <span className="text-[9px] font-bold truncate w-full text-center">{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/10">
                {!isHost && (
                  <button
                    onClick={handleToggleReady}
                    className={`w-full py-3 rounded-xl font-black text-sm transition ${
                      meInLobby?.ready
                        ? 'bg-slate-800 text-emerald-300 border border-emerald-400/40'
                        : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {meInLobby?.ready ? '✓ Ready (Click to Unready)' : 'Mark as Ready'}
                  </button>
                )}

                {isHost ? (
                  <button
                    disabled={!allReady}
                    onClick={handleStartMatch}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {roster.length < 2 ? 'Need at Least 2 Players' : 'Start Monopoly Match'}
                  </button>
                ) : (
                  <div className="text-center text-xs text-slate-400 py-2">
                    Waiting for Host to start the game...
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: ACTIVE GAME BOARD & HUD
  // ============================================================================
  if (!gameState) return null;

  const activePlayer = gameState.players[gameState.currentTurnIndex];
  const me = gameState.players.find((p) => p.id === myPlayerId);
  const isMyTurn = activePlayer?.id === myPlayerId && !activePlayer?.isAI && !activePlayer?.bankrupt;
  const supply = calculateBankSupply(gameState.properties);
  const myPendingTransfer = (gameState.pendingMortgagedTransfers || []).find(
    (item) => item.newOwnerId === myPlayerId
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#0d261e_0%,_#07110e_65%,_#040807_100%)] text-slate-100 flex flex-col overflow-x-hidden">
      {/* Top Bar */}
      <header className="px-3 sm:px-6 py-2.5 bg-slate-950/80 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">🎩</span>
          <span className="font-black tracking-tight text-sm sm:text-base bg-gradient-to-r from-white to-emerald-300 bg-clip-text text-transparent">
            MONOPOLY ROYALE Ken X Kasy
          </span>
          {mode === 'ONLINE' && (
            <button
              onClick={() => {
                navigator.clipboard?.writeText(roomCode);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-black tracking-widest flex items-center gap-1.5"
              title="Copy Room Code"
            >
              {roomCode}
              {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            </button>
          )}
        </div>

        {/* Bank Supply Tracker */}
        <div className="hidden md:flex items-center gap-4 text-xs bg-slate-900/90 px-3.5 py-1.5 rounded-xl border border-white/10">
          <span className="text-slate-400 font-semibold">Bank Supply:</span>
          <span className="flex items-center gap-1 font-bold text-emerald-300">
            <Home className="w-3.5 h-3.5" /> {supply.housesRemaining}/32 Houses
          </span>
          <span className="flex items-center gap-1 font-bold text-rose-300">
            <Building2 className="w-3.5 h-3.5" /> {supply.hotelsRemaining}/12 Hotels
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowTradeModal(true)}
            disabled={!me || me.bankrupt || gameState.turnPhase === 'GAME_OVER'}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 border border-emerald-400/30 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Trade</span>
          </button>
          <button
            onClick={() => setShowRulesModal(true)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
            title="Official Rules"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => setMuted(!muted)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
            title="Toggle Sound"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          <button
            onClick={handleLeaveGame}
            className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-300 hover:text-rose-300"
            title="Leave Game"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Responsive Tabletop Layout */}
      <div className="flex-1 max-w-[1520px] w-full mx-auto p-2 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT / CENTER: CLASSIC LUXURY MONOPOLY BOARD */}
        <div className="lg:col-span-7 xl:col-span-8 flex items-center justify-center">
          <div className="relative w-full max-w-[760px] aspect-square bg-[#cce3d0] rounded-2xl p-1.5 sm:p-2.5 shadow-[0_25px_70px_rgba(0,0,0,0.75),0_0_0_2px_rgba(255,255,255,0.12)] select-none">
            {/* 11x11 Board Grid with 1.6fr corners */}
            <div
              className="w-full h-full grid border-2 border-slate-900 bg-[#d5ebd9] relative overflow-hidden rounded-lg"
              style={{
                gridTemplateColumns: '1.6fr repeat(9, 1fr) 1.6fr',
                gridTemplateRows: '1.6fr repeat(9, 1fr) 1.6fr',
              }}
            >
              {/* Center Board Emblem & Card Decks */}
              <div
                style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
                className="relative flex flex-col items-center justify-center p-4 bg-[radial-gradient(circle,_#e3f3e6_0%,_#cbe3cf_100%)] border border-slate-900/30"
              >
                {/* Community Chest Deck */}
                <div className="absolute top-[11%] left-[11%] -rotate-45 w-20 sm:w-28 h-12 sm:h-16 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 border-2 border-white/80 shadow-lg flex flex-col items-center justify-center text-white p-1">
                  <span className="text-[8px] sm:text-[10px] font-black tracking-wider uppercase text-center leading-tight">
                    Community Chest
                  </span>
                  <span className="text-sm sm:text-lg mt-0.5">💰</span>
                </div>

                {/* Center Logo & Live Dice Display */}
                <div className="text-center z-10 flex flex-col items-center">
                  <div className="px-4 sm:px-7 py-1.5 sm:py-2.5 bg-red-600 border-2 sm:border-4 border-white shadow-xl -rotate-12 mb-3 sm:mb-5">
                    <span className="text-white font-black tracking-[0.18em] text-sm sm:text-2xl drop-shadow">
                      MONOPOLY
                    </span>
                  </div>

                  {/* Live Animated Dice */}
                  <div className="flex items-center gap-3 sm:gap-4 my-1">
                    <DieFace value={gameState.dice?.[0] || 1} rolling={isRollingAnim} />
                    <DieFace value={gameState.dice?.[1] || 1} rolling={isRollingAnim} />
                  </div>

                  {gameState.doublesCount > 0 && (
                    <span className="mt-2 px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow">
                      Doubles ×{gameState.doublesCount}
                    </span>
                  )}
                </div>

                {/* Chance Deck */}
                <div className="absolute bottom-[11%] right-[11%] -rotate-45 w-20 sm:w-28 h-12 sm:h-16 rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 border-2 border-white/80 shadow-lg flex flex-col items-center justify-center text-white p-1">
                  <span className="text-[9px] sm:text-xs font-black tracking-wider uppercase">Chance</span>
                  <span className="text-sm sm:text-lg font-black">?</span>
                </div>

                {/* Floating Live Emotes */}
                <div className="absolute bottom-2 left-2 flex flex-col gap-1 pointer-events-none">
                  {(gameState.emotes || []).slice(-2).map((em) => (
                    <div
                      key={em.id}
                      className="px-2 py-0.5 rounded-full bg-slate-950/80 text-white text-[11px] font-bold flex items-center gap-1 shadow animate-bounce"
                    >
                      <span>{em.emoji}</span>
                      <span className="text-[9px] text-slate-300">{em.sender}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 40 Board Spaces */}
              {BOARD_SPACES.map((space) => {
                const { row, col, side } = getBoardGridCoords(space.id);
                const prop = gameState.properties?.[space.id];
                const owner = prop?.ownerId
                  ? gameState.players.find((p) => p.id === prop.ownerId)
                  : null;
                const ownerToken = owner ? TOKENS.find((t) => t.id === owner.token) : null;
                const groupColor = space.group ? COLOR_GROUPS[space.group]?.hex : null;
                const houses = prop?.houses || 0;

                // Color bar orientation
                const barClass =
                  side === 'bottom'
                    ? 'top-0 left-0 right-0 h-[22%] border-b border-slate-900'
                    : side === 'top'
                    ? 'bottom-0 left-0 right-0 h-[22%] border-t border-slate-900'
                    : side === 'left'
                    ? 'top-0 bottom-0 right-0 w-[22%] border-l border-slate-900'
                    : side === 'right'
                    ? 'top-0 bottom-0 left-0 w-[22%] border-r border-slate-900'
                    : '';

                return (
                  <button
                    key={space.id}
                    onClick={() => setInspectedSpace(space.id)}
                    style={{ gridRow: row, gridColumn: col }}
                    className={`relative border border-slate-900/85 bg-[#e6f4e8] hover:bg-white text-slate-950 flex flex-col items-center justify-between p-0.5 sm:p-1 transition overflow-hidden group ${
                      prop?.mortgaged ? 'opacity-65 bg-slate-300' : ''
                    }`}
                  >
                    {/* Color Group Strip + Houses/Hotel */}
                    {space.type === 'property' && groupColor && (
                      <div
                        className={`absolute ${barClass} flex items-center justify-center gap-0.5`}
                        style={{ backgroundColor: groupColor }}
                      >
                        {houses === 5 && (
                          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-red-600 border border-white rounded-xs shadow" title="Hotel" />
                        )}
                        {houses > 0 &&
                          houses < 5 &&
                          Array.from({ length: houses }).map((_, idx) => (
                            <span
                              key={idx}
                              className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-emerald-400 border border-slate-950 rounded-xs"
                            />
                          ))}
                      </div>
                    )}

                    {/* Owner Indicator Dot */}
                    {ownerToken && (
                      <span
                        className="absolute top-0.5 right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-white shadow z-10"
                        style={{ backgroundColor: ownerToken.color }}
                        title={`Owned by ${owner.name}`}
                      />
                    )}

                    {/* Tile Content */}
                    <div
                      className={`w-full h-full flex flex-col items-center justify-center text-center leading-none ${
                        space.type === 'property'
                          ? side === 'bottom'
                            ? 'pt-2 sm:pt-3'
                            : side === 'top'
                            ? 'pb-2 sm:pb-3'
                            : side === 'left'
                            ? 'pr-2 sm:pr-3'
                            : 'pl-2 sm:pl-3'
                          : ''
                      }`}
                    >
                      {space.type === 'go' && (
                        <>
                          <span className="text-[7px] sm:text-[9px] font-bold uppercase text-slate-700">Collect $200</span>
                          <span className="text-sm sm:text-xl font-black text-red-600 tracking-tighter">GO</span>
                          <span className="text-[10px] sm:text-sm text-red-600 font-black">←</span>
                        </>
                      )}
                      {space.type === 'jail' && (
                        <>
                          <span className="text-[7px] sm:text-[9px] font-extrabold uppercase text-slate-700">Just</span>
                          <span className="text-xs sm:text-base">⛓️</span>
                          <span className="text-[7px] sm:text-[9px] font-extrabold uppercase text-slate-700">Visiting</span>
                        </>
                      )}
                      {space.type === 'freeparking' && (
                        <>
                          <span className="text-[7px] sm:text-[9px] font-extrabold uppercase text-red-600">Free</span>
                          <span className="text-xs sm:text-base">🚗</span>
                          <span className="text-[7px] sm:text-[9px] font-extrabold uppercase text-slate-800">Parking</span>
                        </>
                      )}
                      {space.type === 'gotojail' && (
                        <>
                          <span className="text-[7px] sm:text-[9px] font-extrabold uppercase text-slate-800">Go To</span>
                          <span className="text-xs sm:text-base">👮</span>
                          <span className="text-[7px] sm:text-[9px] font-extrabold uppercase text-red-600">Jail</span>
                        </>
                      )}
                      {space.type === 'chance' && (
                        <>
                          <span className="text-[7px] sm:text-[8px] font-extrabold uppercase text-slate-800">Chance</span>
                          <span className="text-xs sm:text-lg font-black text-orange-600">?</span>
                        </>
                      )}
                      {space.type === 'chest' && (
                        <>
                          <span className="text-[6px] sm:text-[8px] font-extrabold uppercase text-slate-800">Chest</span>
                          <span className="text-xs sm:text-base">📦</span>
                        </>
                      )}
                      {space.type === 'tax' && (
                        <>
                          <span className="text-[6px] sm:text-[8px] font-extrabold uppercase text-slate-800">{space.short}</span>
                          <span className="text-[9px] sm:text-xs font-black text-rose-700">${space.amount}</span>
                        </>
                      )}
                      {space.type === 'railroad' && (
                        <>
                          <span className="text-[6px] sm:text-[8px] font-extrabold uppercase text-slate-900 line-clamp-2">{space.short}</span>
                          <span className="text-[10px] sm:text-sm my-0.5">🚂</span>
                          <span className="text-[7px] sm:text-[9px] font-bold text-slate-700">${space.price}</span>
                        </>
                      )}
                      {space.type === 'utility' && (
                        <>
                          <span className="text-[6px] sm:text-[8px] font-extrabold uppercase text-slate-900 line-clamp-2">{space.short}</span>
                          <span className="text-[10px] sm:text-sm my-0.5">{space.id === 12 ? '💡' : '🚰'}</span>
                          <span className="text-[7px] sm:text-[9px] font-bold text-slate-700">${space.price}</span>
                        </>
                      )}
                      {space.type === 'property' && (
                        <>
                          <span className="text-[6px] sm:text-[8px] font-extrabold uppercase tracking-tighter text-slate-900 line-clamp-2 px-0.5">
                            {space.short}
                          </span>
                          <span className="text-[7px] sm:text-[9px] font-bold text-slate-700 mt-0.5">
                            ${space.price}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}

              {/* Animated Player Tokens Overlay */}
              <div className="absolute inset-0 pointer-events-none z-20">
                {gameState.players
                  .filter((p) => !p.bankrupt)
                  .map((p, idx) => {
                    const pos = visualPositions[p.id] ?? p.position;
                    const coords = getSpaceCenterPercent(pos);
                    const tok = TOKENS.find((t) => t.id === p.token) || TOKENS[0];
                    // Slight offset so multiple tokens on same space stay distinct
                    const offsetAngle = (idx * Math.PI) / 3;
                    const offsetX = Math.cos(offsetAngle) * 1.1;
                    const offsetY = Math.sin(offsetAngle) * 1.1;

                    return (
                      <div
                        key={p.id}
                        style={{
                          left: `${coords.x + offsetX}%`,
                          top: `${coords.y + offsetY}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 ease-out"
                      >
                        <div
                          className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br ${tok.bg} border-2 border-white shadow-[0_4px_10px_rgba(0,0,0,0.65)] flex items-center justify-center text-xs sm:text-base ${
                            activePlayer?.id === p.id ? 'ring-2 ring-amber-300 scale-110' : ''
                          }`}
                        >
                          {tok.emoji}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT HUD: PLAYER STANDINGS, ACTION DECK & ACTIVITY FEED */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-3.5">
          {/* 1. Contextual Action Control Deck */}
          <div className="bg-slate-900/90 backdrop-blur-xl border border-emerald-500/30 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">{TOKENS.find((t) => t.id === activePlayer?.token)?.emoji}</span>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-extrabold">
                    Current Turn
                  </div>
                  <div className="font-black text-sm text-white flex items-center gap-1.5">
                    {activePlayer?.name}
                    {activePlayer?.isAI && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">AI</span>
                    )}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-[11px] font-bold text-slate-300 border border-white/5">
                {BOARD_SPACES[activePlayer?.position || 0]?.short}
              </span>
            </div>

            {/* PHASE: PRE_ROLL */}
            {gameState.turnPhase === 'PRE_ROLL' && (
              <div className="space-y-2">
                {isMyTurn ? (
                  <>
                    {activePlayer.inJail && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 space-y-2">
                        <div className="font-bold">⛓️ You are in Jail (Turn {activePlayer.jailTurns + 1}/3)</div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            disabled={activePlayer.cash < 50}
                            onClick={handlePayJailBail}
                            className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs transition"
                          >
                            Pay $50 Bail
                          </button>
                          <button
                            disabled={(activePlayer.goojfCards || 0) <= 0}
                            onClick={handleUseGoojfCard}
                            className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs transition"
                          >
                            Use Free Card ({activePlayer.goojfCards || 0})
                          </button>
                        </div>
                      </div>
                    )}
                    <button
                      onClick={handleRollDice}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-950/60 flex items-center justify-center gap-2 transition active:scale-[0.98]"
                    >
                      🎲 {activePlayer.inJail ? 'Roll for Doubles to Escape' : 'Roll Dice'}
                    </button>
                  </>
                ) : (
                  <div className="py-3 text-center text-xs text-slate-400 bg-slate-950/60 rounded-xl border border-white/5">
                    Waiting for <strong className="text-white">{activePlayer?.name}</strong> to roll...
                  </div>
                )}
              </div>
            )}

            {/* PHASE: BUY_DECISION */}
            {gameState.turnPhase === 'BUY_DECISION' && gameState.pendingBuySpace !== null && (
              <div className="p-3 rounded-xl bg-slate-950/80 border border-amber-400/30 space-y-2.5">
                {(() => {
                  const sp = BOARD_SPACES[gameState.pendingBuySpace];
                  const grp = sp.group ? COLOR_GROUPS[sp.group] : null;
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: grp?.hex || '#94a3b8' }} />
                          <span className="font-black text-sm">{sp.name}</span>
                        </div>
                        <span className="font-black text-amber-400">${sp.price}</span>
                      </div>
                      {isMyTurn ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            disabled={activePlayer.cash < sp.price}
                            onClick={handleBuyProperty}
                            className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs transition"
                          >
                            Buy (${sp.price})
                          </button>
                          <button
                            onClick={handleDeclineBuyStartAuction}
                            className="py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 font-black text-xs flex items-center justify-center gap-1 transition"
                          >
                            <Gavel className="w-3.5 h-3.5" />
                            Auction
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 text-center">
                          {activePlayer.name} is deciding whether to buy {sp.name}...
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {/* PHASE: POST_ROLL */}
            {gameState.turnPhase === 'POST_ROLL' && (
              <div>
                {isMyTurn ? (
                  <button
                    onClick={handleEndTurn}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 transition"
                  >
                    {gameState.doublesCount > 0 && !gameState.hasRolledThisTurn
                      ? '🎲 Roll Again (Doubles!)'
                      : 'End Turn'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="py-2.5 text-center text-xs text-slate-400 bg-slate-950/60 rounded-xl border border-white/5">
                    {activePlayer?.name} is managing properties / finishing turn...
                  </div>
                )}
              </div>
            )}

            {/* PHASE: DEBT_RESOLUTION */}
            {gameState.turnPhase === 'DEBT_RESOLUTION' && gameState.debt && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 space-y-2.5">
                <div className="flex items-center gap-2 text-rose-300 font-black text-xs">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Debt Due: ${gameState.debt.amount} ({gameState.debt.reason})</span>
                </div>
                {gameState.debt.payerId === myPlayerId ? (
                  <>
                    <p className="text-[11px] text-rose-200/80">
                      Click your properties on the board to sell buildings or mortgage them until you have ${gameState.debt.amount}.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={(me?.cash || 0) < gameState.debt.amount}
                        onClick={handlePayDebt}
                        className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs"
                      >
                        Pay ${gameState.debt.amount}
                      </button>
                      <button
                        onClick={handleDeclareBankruptcy}
                        className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs"
                      >
                        Declare Bankruptcy
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-rose-200/80">
                    Waiting for debtor to raise ${gameState.debt.amount}...
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Player Standings Cards */}
          <div className="bg-slate-900/85 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-extrabold px-1 flex justify-between">
              <span>Players & Portfolios</span>
              <span>Click tiles to manage</span>
            </div>
            <div className="space-y-2">
              {gameState.players.map((p) => {
                const tok = TOKENS.find((t) => t.id === p.token) || TOKENS[0];
                const isTurn = activePlayer?.id === p.id && !p.bankrupt;
                const ownedProps = Object.entries(gameState.properties || {})
                  .filter(([, pr]) => pr.ownerId === p.id)
                  .map(([id]) => Number(id));
                const netWorth = calculateNetWorth(p, gameState.properties);
                const delta = cashDeltas[p.id];

                return (
                  <div
                    key={p.id}
                    className={`relative p-2.5 rounded-xl border transition ${
                      p.bankrupt
                        ? 'bg-slate-950/40 border-white/5 opacity-45'
                        : isTurn
                        ? 'bg-emerald-950/50 border-emerald-400/70 shadow-[0_0_20px_rgba(16,185,129,0.18)]'
                        : 'bg-slate-950/70 border-white/10'
                    }`}
                  >
                    {/* Floating Cash Delta */}
                    {delta && (
                      <span
                        key={delta.key}
                        className={`absolute -top-2.5 right-3 px-2 py-0.5 rounded-full text-[11px] font-black shadow animate-bounce ${
                          delta.amount > 0 ? 'bg-emerald-400 text-slate-950' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {delta.amount > 0 ? `+$${delta.amount}` : `-$${Math.abs(delta.amount)}`}
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${tok.bg} flex items-center justify-center text-lg shrink-0`}>
                          {tok.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm truncate flex items-center gap-1.5">
                            <span className={p.bankrupt ? 'line-through' : ''}>{p.name}</span>
                            {p.id === myPlayerId && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-slate-300">YOU</span>
                            )}
                            {p.inJail && !p.bankrupt && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                                JAIL
                              </span>
                            )}
                            {(p.goojfCards || 0) > 0 && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold" title="Get Out of Jail Free">
                                🎟️×{p.goojfCards}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {p.bankrupt ? 'Bankrupt' : `Net Worth: $${netWorth.toLocaleString()}`}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-black text-sm sm:text-base text-amber-300">
                          ${p.cash.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Owned Property Color Dots */}
                    {!p.bankrupt && ownedProps.length > 0 && (
                      <div className="mt-2 pt-1.5 border-t border-white/5 flex flex-wrap gap-1">
                        {ownedProps.map((id) => {
                          const sp = BOARD_SPACES[id];
                          const grp = COLOR_GROUPS[sp.group];
                          const isMort = gameState.properties[id]?.mortgaged;
                          return (
                            <button
                              key={id}
                              onClick={() => setInspectedSpace(id)}
                              title={`${sp.name}${isMort ? ' (Mortgaged)' : ''}`}
                              style={{ backgroundColor: grp?.hex || '#64748b' }}
                              className={`w-3.5 h-2 rounded-xs border border-white/40 hover:scale-125 transition ${
                                isMort ? 'opacity-35' : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Live Activity Feed & Multiplayer Chat */}
          <div className="bg-slate-900/85 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden flex flex-col h-64">
            <div className="px-3 py-2 bg-slate-950/70 border-b border-white/10 flex items-center justify-between">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setActiveTab('LOG')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    activeTab === 'LOG' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Activity Feed
                </button>
                <button
                  onClick={() => setActiveTab('CHAT')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                    activeTab === 'CHAT' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3 h-3" />
                  Chat
                </button>
              </div>

              {/* Quick Emote Bar */}
              <div className="flex items-center gap-1">
                {EMOTES.map((em) => (
                  <button
                    key={em}
                    onClick={() => handleSendEmote(em)}
                    className="hover:scale-125 transition text-sm px-0.5"
                    title="Send Reaction"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'LOG' ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-xs">
                {(gameState.logs || []).map((entry) => (
                  <div
                    key={entry.id}
                    className={`px-2.5 py-1.5 rounded-lg border border-white/5 ${
                      entry.type === 'danger'
                        ? 'bg-rose-950/40 text-rose-200'
                        : entry.type === 'success'
                        ? 'bg-emerald-950/40 text-emerald-200'
                        : entry.type === 'money'
                        ? 'bg-amber-950/30 text-amber-200'
                        : 'bg-slate-950/50 text-slate-300'
                    }`}
                  >
                    {entry.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-xs">
                  {(gameState.chat || []).length === 0 && (
                    <div className="text-slate-500 text-center italic mt-6">Say hello to your fellow tycoons!</div>
                  )}
                  {(gameState.chat || []).map((msg) => (
                    <div key={msg.id} className="bg-slate-950/60 px-2.5 py-1.5 rounded-lg">
                      <span className="font-bold text-emerald-400">{msg.sender}: </span>
                      <span className="text-slate-200">{msg.text}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendChat} className="p-2 border-t border-white/10 flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Type message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-emerald-400"
                  />
                  <button type="submit" className="p-2 rounded-lg bg-emerald-500 text-slate-950 font-bold">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================
          MODALS & OVERLAYS
      ======================================================================== */}

      {/* 1. Chance / Community Chest Card Reveal Modal */}
      {gameState.turnPhase === 'CARD_REVEAL' && gameState.activeCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl border-4 text-center space-y-4 ${
              gameState.activeCard.deck === 'Chance'
                ? 'bg-gradient-to-br from-orange-500 to-amber-600 border-amber-200 text-slate-950'
                : 'bg-gradient-to-br from-sky-500 to-blue-700 border-sky-200 text-white'
            }`}
          >
            <div className="text-xs font-black uppercase tracking-[0.25em] opacity-85">
              {gameState.activeCard.deck}
            </div>
            <div className="text-4xl">{gameState.activeCard.deck === 'Chance' ? '❓' : '💰'}</div>
            <p className="text-base sm:text-lg font-black leading-snug">{gameState.activeCard.text}</p>
            {gameState.activeCard.playerId === myPlayerId ? (
              <button
                onClick={handleResolveCard}
                className="w-full py-3 rounded-xl bg-slate-950 text-white font-black text-sm hover:bg-slate-900 transition shadow-lg"
              >
                Continue
              </button>
            ) : (
              <div className="text-xs font-bold opacity-85">
                Waiting for {activePlayer?.name} to acknowledge...
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Live Multiplayer Bank Auction Modal */}
      {gameState.turnPhase === 'AUCTION' && gameState.auction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-amber-400/40 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
            {(() => {
              const auc = gameState.auction;
              const sp = BOARD_SPACES[auc.spaceId];
              const leader = gameState.players.find((p) => p.id === auc.highestBidderId);
              const myPassed = auc.passedIds.includes(myPlayerId);
              const canIBid = me && !me.bankrupt && !myPassed;
              const baseBid = auc.highestBidderId ? auc.currentBid : 0;

              return (
                <>
                  <div className="p-4 bg-gradient-to-r from-amber-600/30 to-slate-900 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Gavel className="w-5 h-5 text-amber-400" />
                      <span className="font-black text-base">LIVE BANK AUCTION</span>
                    </div>
                    <span className="text-xs text-slate-400">List Price: ${sp.price}</span>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="text-center bg-slate-950/80 p-4 rounded-2xl border border-white/10">
                      <div className="text-lg font-black text-white">{sp.name}</div>
                      <div className="text-3xl font-black text-amber-400 mt-1">${auc.currentBid}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {leader ? `Highest Bidder: ${leader.name}` : 'Opening Bid: $10'}
                      </div>
                    </div>

                    {canIBid ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-3 gap-2">
                          {[10, 50, 100].map((inc) => {
                            const target = auc.highestBidderId ? auc.currentBid + inc : Math.max(10, inc);
                            return (
                              <button
                                key={inc}
                                disabled={me.cash < target}
                                onClick={() => handleAuctionBid(myPlayerId, target)}
                                className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs transition"
                              >
                                Bid ${target}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder={`Min $${baseBid + 1}`}
                            value={customBid}
                            onChange={(e) => setCustomBid(e.target.value)}
                            className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold"
                          />
                          <button
                            onClick={() => {
                              const val = Number(customBid);
                              if (val > baseBid && val <= me.cash) {
                                handleAuctionBid(myPlayerId, val);
                                setCustomBid('');
                              }
                            }}
                            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs"
                          >
                            Bid
                          </button>
                          <button
                            onClick={() => handleAuctionPass(myPlayerId)}
                            className="px-4 py-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white font-black text-xs"
                          >
                            Pass
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center text-xs text-slate-400 py-2">
                        {myPassed ? 'You passed on this auction.' : 'Auction in progress...'}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 3. Incoming Trade Offer Modal */}
      {gameState.tradeOffer && gameState.tradeOffer.toId === myPlayerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-emerald-400/40 rounded-3xl shadow-2xl p-5 space-y-4">
            {(() => {
              const offer = gameState.tradeOffer;
              const fromP = gameState.players.find((p) => p.id === offer.fromId);
              return (
                <>
                  <div className="flex items-center gap-2 text-emerald-400 font-black text-base">
                    <ArrowLeftRight className="w-5 h-5" />
                    <span>Trade Offer from {fromP?.name}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-emerald-500/20 space-y-1">
                      <div className="font-bold text-emerald-400">You Receive:</div>
                      {offer.offerCash > 0 && <div className="font-black text-amber-300">+ ${offer.offerCash} Cash</div>}
                      {offer.offerGoojf > 0 && <div>+ Get Out of Jail Free</div>}
                      {(offer.offerProps || []).map((id) => (
                        <div key={id}>• {BOARD_SPACES[id].name}</div>
                      ))}
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-xl border border-rose-500/20 space-y-1">
                      <div className="font-bold text-rose-400">You Give:</div>
                      {offer.requestCash > 0 && <div className="font-black text-amber-300">- ${offer.requestCash} Cash</div>}
                      {offer.requestGoojf > 0 && <div>- Get Out of Jail Free</div>}
                      {(offer.requestProps || []).map((id) => (
                        <div key={id}>• {BOARD_SPACES[id].name}</div>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => handleRespondTrade(true)}
                      className="py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm"
                    >
                      Accept Deal
                    </button>
                    <button
                      onClick={() => handleRespondTrade(false)}
                      className="py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm"
                    >
                      Decline
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 4. Mortgaged Property Transfer Choice Modal (Official Rule) */}
      {myPendingTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-amber-400/40 rounded-2xl p-5 space-y-3 text-center">
            {(() => {
              const sp = BOARD_SPACES[myPendingTransfer.spaceId];
              const fee10 = Math.ceil(sp.mortgage * 0.1);
              const fullUnmort = Math.ceil(sp.mortgage * 1.1);
              return (
                <>
                  <h4 className="font-black text-base text-amber-300">Mortgaged Deed Acquired</h4>
                  <p className="text-xs text-slate-300">
                    You received <strong>{sp.name}</strong> mortgaged. Per official rules, you must either pay the 10% transfer fee (${fee10}) now or unmortgage immediately (${fullUnmort}).
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      disabled={(me?.cash || 0) < fullUnmort}
                      onClick={() => handleResolveMortgagedTransfer(true)}
                      className="py-2.5 rounded-xl bg-emerald-500 disabled:opacity-40 text-slate-950 font-black text-xs"
                    >
                      Unmortgage (${fullUnmort})
                    </button>
                    <button
                      onClick={() => handleResolveMortgagedTransfer(false)}
                      className="py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs"
                    >
                      Pay 10% (${fee10})
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* 5. Title Deed Inspection & Building Modal */}
      <TitleDeedModal
        spaceId={inspectedSpace}
        gameState={gameState}
        myPlayerId={myPlayerId}
        onClose={() => setInspectedSpace(null)}
        onAction={handlePropertyAction}
      />

      {/* 6. Trade Builder Modal */}
      {showTradeModal && (
        <TradeBuilderModal
          gameState={gameState}
          myPlayerId={myPlayerId}
          onClose={() => setShowTradeModal(false)}
          onProposeTrade={handleProposeTrade}
        />
      )}

      {/* 7. Victory Podium Modal */}
      {gameState.turnPhase === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="w-full max-w-md bg-gradient-to-b from-slate-900 to-emerald-950 border-2 border-amber-400/60 rounded-3xl p-7 text-center shadow-2xl space-y-5">
            <Trophy className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
            <div>
              <div className="text-xs uppercase tracking-[0.25em] text-amber-300 font-black">Monopoly Champion</div>
              <h2 className="text-3xl font-black text-white mt-1">
                {gameState.players.find((p) => p.id === gameState.winnerId)?.name || 'Winner'}
              </h2>
            </div>
            <div className="bg-slate-950/70 rounded-2xl p-4 space-y-2 text-left">
              {[...gameState.players]
                .sort((a, b) => calculateNetWorth(b, gameState.properties) - calculateNetWorth(a, gameState.properties))
                .map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between text-xs py-1 border-b border-white/5 last:border-0">
                    <span className="font-bold">
                      #{idx + 1} {TOKENS.find((t) => t.id === p.token)?.emoji} {p.name}
                    </span>
                    <span className="font-black text-amber-300">
                      ${calculateNetWorth(p, gameState.properties).toLocaleString()}
                    </span>
                  </div>
                ))}
            </div>
            <button
              onClick={handleLeaveGame}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm shadow-lg"
            >
              Return to Main Menu
            </button>
          </div>
        </div>
      )}

      {showRulesModal && <OfficialRulesModal onClose={() => setShowRulesModal(false)} />}
    </div>
  );
}

function OfficialRulesModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-white/15 rounded-2xl p-6 text-slate-200 space-y-4 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-black text-lg text-white">Official Monopoly Rules Summary</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10"><X className="w-5 h-5" /></button>
        </div>
        <ul className="space-y-2.5 text-xs leading-relaxed text-slate-300">
          <li><strong className="text-emerald-400">Starting Cash:</strong> Each player begins with $1,500 and collects $200 every time they pass or land on GO.</li>
          <li><strong className="text-emerald-400">Buying & Auctions:</strong> Landing on an unowned property allows you to buy it at list price. If declined, the Bank immediately auctions it to all players starting at $10.</li>
          <li><strong className="text-emerald-400">Color Sets & Even Building:</strong> Owning all properties in a color group doubles unimproved base rent. Houses and Hotels must be built and sold evenly across the color group.</li>
          <li><strong className="text-emerald-400">Bank Supply Cap:</strong> Strictly 32 Houses and 12 Hotels exist in the Bank.</li>
          <li><strong className="text-emerald-400">Doubles & Jail:</strong> Rolling doubles gives a bonus roll; 3 consecutive doubles sends you straight to Jail. In Jail, you may pay $50 bail, use a Get Out of Jail Free card, or try rolling doubles (up to 3 turns).</li>
          <li><strong className="text-emerald-400">Mortgages & Bankruptcy:</strong> Mortgaged properties collect no rent and unmortgage at Mortgage + 10%. If you cannot pay a debt after selling buildings and mortgaging, you declare bankruptcy to your creditor.</li>
        </ul>
      </div>
    </div>
  );
}
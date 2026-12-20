import { STRING_TYPES } from './stringTypes';
import type { StringJob, StringType } from './types';

/** Popular racquets by brand. Edit freely: values are stored as plain text. */
export const RACQUET_CATALOG: Record<string, string[]> = {
  Wilson: [
    'Defyer 98 Pro',
    'Defyer 100',
    'Defyer 100L',
    'Defyer 100UL',
    'Pro Staff 85',
    'Pro Staff 6.0 85',
    'Pro Staff 6.0 95',
    'Pro Staff 97',
    'Pro Staff 97L',
    'Pro Staff RF97 Autograph',
    'Pro Staff Six.One 95',
    'Pro Staff Six.One Tour 90',
    'Pro Staff Team Classic',
    'Blade 98 16x19',
    'Blade 98 18x20',
    'Blade Pro 98 16x19',
    'Blade 100',
    'Blade 100L',
    'Blade 101L',
    'Blade 104',
    'Clash 98',
    'Clash 100',
    'Clash 100 Pro',
    'Clash 100L',
    'Clash 100UL',
    'Clash 108',
    'Ultra 95',
    'Ultra 100',
    'Ultra 100L',
    'Ultra 108',
    'Ultra Pro 16x19',
    'Shift 99',
    'Shift 99 Pro',
    'Shift 99L',
    'Burn 95',
    'Burn 100',
    'Burn 100S',
    'Burn 100LS',
    'Burn FST 99',
    'Profile 2.7',
    'Profile Tour',
    'Tour Yayuk Basuki',
    'nCode nSix-One 95',
    'K Factor KSix-One 95',
    'K Factor KBlade 98',
    'K Factor KPro Staff 97',
    'BLX Blade 98',
    'BLX Six.One 95',
    'BLX Pro Staff 97',
    'Hammer 5.0',
    'Hammer 6.2',
    'Triad 3',
    'Triad 5',
    'Juice 100',
    'Juice 100S',
    'Juice Pro 96',
    'Steam 99S',
    'Steam 105S',
  ],
  Babolat: [
    'Pure Aero',
    'Pure Aero 98',
    'Pure Aero Team',
    'Pure Aero Lite',
    'Pure Aero +',
    'Pure Aero Rafa',
    'Pure Aero VS',
    'Pure Aero Tour',
    'Pure Drive',
    'Pure Drive 98',
    'Pure Drive 107',
    'Pure Drive 110',
    'Pure Drive Team',
    'Pure Drive Lite',
    'Pure Drive +',
    'Pure Drive Tour',
    'Pure Drive VS',
    'Pure Drive Roddick',
    'Pure Drive GT',
    'Pure Strike 97',
    'Pure Strike 98 16x19',
    'Pure Strike 98 18x20',
    'Pure Strike 100',
    'Pure Strike VS',
    'Pure Strike Tour',
    'Pure Strike Team',
    'Pure Strike Evo',
    'Evo Aero',
    'Evo Aero Lite',
    'Evo Strike',
    'Evo Drive',
    'Evo Drive Lite',
    'Boost Aero',
    'Boost Drive',
    'Boost Strike',
    'Drive Max 110',
    'Aero Pro Drive',
    'Aero Pro Drive GT',
    'Aero Storm',
    'Pure Storm',
    'Pure Control',
    'Contact Team',
  ],
  Head: [
    'Speed MP',
    'Speed MP L',
    'Speed MP UL',
    'Speed Pro',
    'Speed Tour',
    'Speed Team',
    'Radical MP',
    'Radical Pro',
    'Radical Elite',
    'Radical Team',
    'Radical OS',
    'Radical Tour',
    'Prestige MP',
    'Prestige MP L',
    'Prestige Pro',
    'Prestige Classic 600',
    'Prestige Tour',
    'Prestige Mid',
    'Prestige Rev Pro',
    'Gravity MP',
    'Gravity MP L',
    'Gravity Pro',
    'Gravity Tour',
    'Gravity Team',
    'Extreme MP',
    'Extreme MP L',
    'Extreme MP XL',
    'Extreme MP UL',
    'Extreme Pro',
    'Extreme Tour',
    'Extreme Elite',
    'Extreme Team',
    'Boom MP',
    'Boom MP L',
    'Boom MP UL',
    'Boom Pro',
    'Boom Elite',
    'Boom Team',
    'Instinct MP',
    'Instinct Team',
    'Instinct Team L',
    'Instinct PWR 115',
    'Pro Tour 630',
    'Ti.S6',
    'Ti.S5',
    'Ti.Radical',
    'Liquidmetal Radical',
    'Liquidmetal Prestige',
    'Microgel Radical',
    'Microgel Prestige',
    'Microgel Extreme',
    'Flexpoint Radical',
    'Flexpoint Prestige',
    'i.Radical',
    'i.Prestige',
    'i.S12',
    'Youtek IG Speed MP',
    'Youtek IG Radical MP',
    'Youtek IG Prestige MP',
    'Youtek Graphene Speed MP',
    'Graphene 360 Speed MP',
    'Graphene 360+ Speed MP',
    'Graphene 360+ Radical MP',
    'Graphene 360+ Prestige MP',
    'Graphene 360+ Gravity MP',
    'Graphene 360+ Extreme MP',
    'Graphene 360+ Instinct MP',
    'Graphene 360+ Boom MP',
  ],
  Yonex: [
    'EZONE 98',
    'EZONE 98 Tour',
    'EZONE 98+',
    'EZONE 100',
    'EZONE 100L',
    'EZONE 100SL',
    'EZONE 100+',
    'EZONE 105',
    'EZONE DR 98',
    'EZONE Ai 98',
    'EZONE Ai 100',
    'EZONE Xi 98',
    'VCORE 95',
    'VCORE 98',
    'VCORE 98 Tour',
    'VCORE 100',
    'VCORE 100+',
    'VCORE Pro 97',
    'VCORE Pro 100',
    'VCORE Duel G 97',
    'VCORE Tour G 97',
    'VCORE SV 98',
    'VCORE Si 98',
    'VCORE Xi 98',
    'VCORE Xi 100',
    'Percept 97',
    'Percept 97D',
    'Percept 97H',
    'Percept 97L',
    'Percept 100',
    'Percept 100D',
    'Percept 100L',
    'Astrel 100',
    'Astrel 105',
    'Astrel 115',
    'Astrel 120',
    'Muse 98',
    'RDS 001 MP',
    'RDiS 100',
  ],
  Prince: [
    'Tour 95',
    'Tour 98',
    'Tour 100',
    'Tour Pro 100',
    'Textreme Tour 98',
    'Textreme Tour 100',
    'Ripstick 98',
    'Ripstick 100',
    'Ripstick 100 280g',
    'Phantom 93P',
    'Phantom 100X',
    'Phantom 100P',
    'Phantom 107G',
    'Phantom Pro 100',
    'Beast 100',
    'Beast 104',
    'Ripcord 98 XS',
    'Twistpower X100',
    'Premier 105',
    'Legacy 105',
    'Graphite 90',
    'Thunderstick',
    'Triple Threat Bandit',
    'Triple Threat Rebel',
    'Triple Threat Hornet',
    'Triple Threat Warrior',
    'O3 Tour',
    'O3 Speedport Black',
    'O3 Hybrid Hornet',
    'EXO3 Rebel 98',
    'EXO3 Tour 100',
    'EXO3 Warrior 100',
  ],
  Tecnifibre: [
    'T-Fight 280',
    'T-Fight 295',
    'T-Fight 300',
    'T-Fight 300 Isoflex',
    'T-Fight 305',
    'T-Fight 305S',
    'T-Fight 315',
    'T-Fight 315 Isoflex',
    'T-Fight 320',
    'T-Fight 325',
    'T-Fight RS 300',
    'T-Flash 300',
    'TF40 290',
    'TF40 305',
    'TF40 315',
    'TF-X1 275',
    'TF-X1 285',
    'TF-X1 300',
    'TF-X1 305',
    'Tempo 285',
    'Tempo 298 Iga',
    'Fire 285',
    'Fire 300',
    'Fire 305S',
  ],
  Dunlop: [
    'CX 200',
    'CX 200 LS',
    'CX 200 OS',
    'CX 200 Tour',
    'CX 400',
    'CX 400 Tour',
    'SX 300',
    'SX 300 Tour',
    'SX 300 LS',
    'SX 300 Lite',
    'SX 600',
    'FX 500',
    'FX 500 Tour',
    'FX 500 LS',
    'FX 500 Lite',
    'FX Team 100',
    'FX 700',
    'LX 1000',
    'Force 98',
    'Force 100',
    'Max 200G',
    'Muscleweave Max 200G',
    'Aerogel 4D 200',
    'Biomimetic 200',
    'Biomimetic 300',
    'Biomimetic 500',
  ],
  Volkl: [
    'Vostra V1 Pro',
    'Vostra V1 MP',
    'Vostra V1 OS',
    'Vostra V1 Power Arm',
    'Vostra V2',
    'Vostra V3',
    'Vostra V8',
    'Vostra V9',
    'Vostra V10',
    'V-Cell V1 Pro',
    'V-Cell V1 MP',
    'V-Cell V1 OS',
    'V-Cell 8',
    'V-Cell 10',
    'V1 Classic',
    'V1 EVO',
    'V-Feel 8',
    'V-Feel 10',
    'Super G 8',
    'Super G 10',
    'Organix 5',
    'Organix 6',
    'Organix 8',
    'Organix 9',
    'Organix 10',
    'Catapult 10',
    'Tour 8',
    'Tour 10 V-Engine',
    'Power Bridge 10 Mid',
    'DNX 8',
    'DNX 10',
  ],
  Pacific: ['BXT X Force Pro', 'BXT X Fast Pro'],
};

export const STRINGER_OPTIONS = ['Bandung Sports', 'BWE'] as const;

export interface StringModel {
  model: string;
  type: StringType;
  gauges: string[];
}

const s = (type: StringType, model: string, ...gauges: string[]): StringModel => ({
  model,
  type,
  gauges,
});

/**
 * Strings by brand, compiled from retailer catalogs (Tennis Warehouse, Tennis Express and
 * brand sites). Each model carries its type and available metric gauges so neither needs
 * guessing. Add new models here; values are stored as plain text, so adding never breaks saved data.
 */
export const STRING_CATALOG: Record<string, StringModel[]> = {
  Restring: [
    s('poly', 'Zero', '1.23 mm', '1.28 mm'),
    s('poly', 'Sync', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Slap', '1.23 mm', '1.28 mm'),
    s('poly', 'Vivo', '1.23 mm', '1.28 mm'),
  ],
  Luxilon: [
    s('poly', 'ALU Power', '1.10 mm', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'ALU Power Rough', '1.25 mm', '1.30 mm'),
    s('poly', 'ALU Power Soft', '1.25 mm'),
    s('poly', 'ALU Power Spin', '1.27 mm'),
    s('poly', 'ALU Power Vibe', '1.25 mm'),
    s('poly', '4G', '1.20 mm', '1.25 mm', '1.30 mm', '1.41 mm'),
    s('poly', '4G Soft', '1.25 mm'),
    s('poly', '4G Rough', '1.25 mm'),
    s('poly', 'Element', '1.25 mm', '1.30 mm'),
    s('poly', 'Element Rough', '1.30 mm'),
    s('poly', 'Savage', '1.27 mm'),
    s('poly', 'Adrenaline', '1.25 mm', '1.30 mm'),
    s('poly', 'Big Banger Original', '1.30 mm'),
    s('poly', 'Eco Power', '1.25 mm'),
    s('poly', 'Eco Rough', '1.25 mm'),
    s('poly', 'Eco Spin', '1.25 mm'),
    s('poly', 'Timo', '1.10 mm', '1.17 mm'),
    s('poly', 'M2 Pro', '1.25 mm'),
    s('natural', 'Natural Gut', '1.20 mm', '1.25 mm', '1.30 mm'),
  ],
  Babolat: [
    s('poly', 'RPM Blast', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'RPM Rough', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'RPM Soft', '1.25 mm', '1.30 mm'),
    s('poly', 'RPM Hurricane', '1.25 mm', '1.30 mm'),
    s('poly', 'RPM Power', '1.25 mm', '1.30 mm'),
    s('poly', 'RPM Team', '1.25 mm', '1.30 mm'),
    s('poly', 'Pro Hurricane Tour', '1.25 mm', '1.30 mm'),
    s('poly', 'Pro Hurricane', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Xcel', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Xcel Power', '1.25 mm', '1.30 mm'),
    s('multi', 'Origin', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Addixion', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Xalt', '1.25 mm', '1.30 mm'),
    s('syngut', 'Syn Gut', '1.25 mm', '1.30 mm'),
    s('natural', 'VS Touch', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('natural', 'Touch Tonic', '1.30 mm', '1.35 mm', '1.40 mm'),
  ],
  Wilson: [
    s('poly', 'Revolve', '1.15 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Revolve Spin', '1.25 mm', '1.30 mm'),
    s('poly', 'Revolve Twist', '1.25 mm', '1.30 mm'),
    s('poly', 'Duraspin', '1.35 mm'),
    s('multi', 'NXT', '1.24 mm', '1.30 mm'),
    s('multi', 'NXT Control', '1.32 mm'),
    s('multi', 'NXT Power', '1.21 mm', '1.26 mm', '1.30 mm'),
    s('multi', 'NXT Soft', '1.30 mm'),
    s('multi', 'NXT Tour', '1.26 mm', '1.30 mm'),
    s('multi', 'Sensation', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Sensation Plus', '1.28 mm', '1.34 mm'),
    s('multi', 'Stamina Power', '1.25 mm', '1.32 mm', '1.35 mm'),
    s('multi', 'Stamina Spin', '1.25 mm', '1.32 mm', '1.35 mm'),
    s('syngut', 'Synthetic Gut', '1.25 mm', '1.30 mm', '1.40 mm'),
    s('syngut', 'Synthetic Gut Power', '1.25 mm', '1.30 mm'),
    s('natural', 'Natural Gut', '1.25 mm', '1.30 mm', '1.35 mm'),
  ],
  Head: [
    s('poly', 'Hawk', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Hawk Rough', '1.25 mm', '1.30 mm'),
    s('poly', 'Hawk Touch', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Hawk Touch Rough', '1.25 mm', '1.30 mm'),
    s('poly', 'Hawk Power', '1.25 mm', '1.30 mm'),
    s('poly', 'Hawk Tour', '1.25 mm', '1.30 mm'),
    s('poly', 'Hawk Tour rPET', '1.25 mm', '1.30 mm'),
    s('poly', 'Lynx', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Lynx Tour', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Lynx Power', '1.25 mm', '1.30 mm'),
    s('poly', 'Lynx Touch', '1.25 mm', '1.30 mm'),
    s('poly', 'Sonic Pro', '1.25 mm', '1.30 mm'),
    s('poly', 'Sonic Pro Edge', '1.25 mm', '1.30 mm'),
    s('poly', 'Sonic Pro Tour rPET', '1.25 mm', '1.30 mm'),
    s('multi', 'RIP Control', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('multi', 'Velocity MLT', '1.25 mm', '1.30 mm'),
    s('multi', 'Reflex MLT', '1.25 mm', '1.30 mm', '1.35 mm', '1.40 mm'),
    s('multi', 'Intellitour', '1.25 mm', '1.30 mm'),
    s('syngut', 'FiberGel Power', '1.30 mm'),
    s('syngut', 'Synthetic Gut PPS', '1.15 mm', '1.25 mm', '1.30 mm'),
  ],
  Tecnifibre: [
    s('poly', 'Razor Code', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Razor Code Carbon', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Razor Soft', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Razor Spin', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Black Code', '1.18 mm', '1.24 mm', '1.28 mm', '1.32 mm'),
    s('poly', 'Pro Red Code', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Ice Code', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Ruff Code', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', '4S', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Tecni Spin', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Tecni Power', '1.24 mm'),
    s('poly', 'Tecni Fuse', '1.24 mm', '1.28 mm'),
    s('multi', 'X-One Biphase', '1.18 mm', '1.24 mm', '1.30 mm', '1.34 mm'),
    s('multi', 'NRG2', '1.18 mm', '1.24 mm', '1.32 mm'),
    s('multi', 'NRG2 SPL', '1.18 mm', '1.24 mm', '1.32 mm'),
    s('multi', 'Triax', '1.28 mm', '1.33 mm', '1.38 mm'),
    s('multi', 'TGV', '1.25 mm', '1.30 mm', '1.35 mm', '1.40 mm'),
    s('multi', 'XR3', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Multifeel', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('syngut', 'Synthetic Gut', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('syngut', 'Duramix', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('natural', 'Natural Gut', '1.25 mm', '1.30 mm'),
  ],
  Solinco: [
    s('poly', 'Hyper-G', '1.05 mm', '1.10 mm', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Hyper-G Soft', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Hyper-G Round', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Hyper-G Diamond Rough', '1.20 mm'),
    s('poly', 'Tour Bite', '1.05 mm', '1.10 mm', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Tour Bite Soft', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Tour Bite Diamond Rough', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Confidential', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Confidential Soft', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Revolution', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Barb Wire', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Mach-10', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Outlast', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('multi', 'Vanquish', '1.20 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'X-Natural', '1.20 mm', '1.30 mm', '1.35 mm'),
    s('syngut', 'Pro Stacked', '1.20 mm', '1.30 mm', '1.35 mm'),
  ],
  Yonex: [
    s('poly', 'Poly Tour Pro', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Poly Tour Strike', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Poly Tour Spin', '1.20 mm', '1.25 mm'),
    s('poly', 'Poly Tour Rev', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Poly Tour Fire', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Poly Tour Drive', '1.25 mm'),
    s('poly', 'Poly Tour Tough', '1.25 mm'),
    s('poly', 'Poly Tour Air', '1.25 mm'),
    s('poly', 'Poly Tour Force', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('multi', 'Rexis Comfort', '1.25 mm', '1.30 mm'),
    s('multi', 'Rexis Activate', '1.25 mm', '1.30 mm'),
    s('multi', 'Rexis Speed', '1.25 mm', '1.30 mm'),
    s('multi', 'Rexis Feel', '1.25 mm', '1.30 mm'),
    s('multi', 'Multi Sensa', '1.25 mm', '1.30 mm'),
    s('syngut', 'Dynawire', '1.25 mm', '1.30 mm'),
  ],
  Toroline: [
    s('poly', 'O-Toro', '1.23 mm'),
    s('poly', 'O-Toro Tour', '1.15 mm', '1.20 mm', '1.23 mm'),
    s('poly', 'O-Toro Spin', '1.23 mm'),
    s('poly', 'Wasabi X', '1.23 mm'),
    s('poly', 'K-Pop', '1.23 mm', '1.24 mm'),
    s('poly', 'K-Pop Spin', '1.23 mm'),
    s('poly', 'Caviar', '1.16 mm', '1.20 mm', '1.24 mm'),
    s('poly', 'Enso Pro', '1.24 mm', '1.25 mm'),
    s('poly', 'Truffle X', '1.30 mm'),
    s('poly', 'Absolute', '1.20 mm'),
    s('poly', 'A5', '1.20 mm', '1.23 mm', '1.25 mm'),
  ],
  Grapplesnake: [
    s('poly', 'Alpha', '1.25 mm'),
    s('poly', 'Tour M8', '1.25 mm', '1.30 mm'),
    s('poly', 'Tour Sniper', '1.25 mm', '1.30 mm'),
    s('poly', 'Tour Mako', '1.25 mm'),
    s('poly', 'Irukandji 2.0', '0.90 x 1.45 mm'),
    s('poly', 'GameChanger', '1.20 mm'),
  ],
  Kirschbaum: [
    s('poly', 'Max Power', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Max Power Rough', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Pro Line II', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Pro Line Rough', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Pro Line Evolution', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Xplosive Speed', '1.13 mm', '1.18 mm', '1.23 mm', '1.28 mm', '1.33 mm'),
    s('poly', 'Super Smash', '1.20 mm', '1.23 mm', '1.25 mm', '1.28 mm', '1.30 mm'),
    s('poly', 'Black Shark', '1.25 mm', '1.30 mm'),
    s('poly', 'Competition', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Spiky Shape', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
  ],
  Prince: [
    s('poly', 'Beast XP', '1.25 mm', '1.30 mm'),
    s('multi', 'Premier Touch', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Premier Control', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('multi', 'Premier Power', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('syngut', 'Synthetic Gut Duraflex', '1.15 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('syngut', 'Synthetic Gut Original', '1.25 mm', '1.30 mm'),
    s('syngut', 'Lightning XX', '1.25 mm', '1.30 mm'),
  ],
  Gamma: [
    s('poly', 'Moto', '1.14 mm', '1.24 mm', '1.29 mm'),
    s('poly', 'Zo Verve', '1.25 mm', '1.32 mm'),
    s('poly', 'Zo Power', '1.25 mm'),
    s('poly', 'Ocho', '1.25 mm', '1.30 mm'),
    s('multi', 'Live Wire Professional', '1.22 mm', '1.27 mm', '1.32 mm'),
    s('syngut', 'Live Wire XP', '1.27 mm', '1.32 mm'),
  ],
  Diadem: [
    s('poly', 'Solstice Power', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Solstice Black', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Solstice Black Rough', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Elevate', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Rise', '1.20 mm', '1.25 mm', '1.30 mm'),
  ],
  'Weiss CANNON': [
    s('poly', 'Ultra Cable', '1.23 mm'),
    s('poly', 'Silverstring', '1.20 mm', '1.25 mm'),
  ],
  'Signum Pro': [
    s('poly', 'Poly Plasma', '1.18 mm', '1.23 mm', '1.28 mm', '1.33 mm'),
    s('poly', 'Poly Plasma Pure', '1.18 mm', '1.23 mm', '1.28 mm'),
    s('poly', 'Hexonic', '1.20 mm', '1.25 mm', '1.30 mm'),
  ],
  Isospeed: [
    s('poly', 'Baseline', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Baseline Rough', '1.20 mm', '1.25 mm', '1.30 mm', '1.35 mm'),
    s('poly', 'Cream', '1.23 mm', '1.28 mm'),
    s('poly', 'Professional', '1.20 mm'),
  ],
  Ashaway: [
    s('poly', 'MonoGut ZX', '1.22 mm', '1.27 mm'),
  ],
  Volkl: [
    s('poly', 'Cyclone', '1.10 mm', '1.15 mm', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Cyclone Tour', '1.20 mm', '1.25 mm', '1.30 mm'),
  ],
  Dunlop: [
    s('poly', 'Explosive Spin', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Explosive Bite', '1.27 mm', '1.32 mm'),
    s('poly', 'Explosive Speed', '1.25 mm', '1.30 mm'),
    s('poly', 'Explosive Tour', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('multi', 'Silk', '1.22 mm', '1.25 mm', '1.30 mm'),
  ],
  "Pro's Pro": [
    s('poly', 'Hexaspin Twist', '1.20 mm', '1.25 mm', '1.30 mm'),
    s('poly', 'Hexaspin', '1.20 mm', '1.25 mm', '1.30 mm'),
  ],
};

export interface HybridPackSide {
  brand: string;
  model: string;
  gauge?: string;
}

export interface HybridPack {
  id: string;
  brand: string;
  name: string;
  mains: HybridPackSide;
  crosses: HybridPackSide;
}

/**
 * Pre-packaged hybrid sets that auto-fill the individual mains and crosses pickers.
 * Default order is arbitrary when the manufacturer leaves orientation up to the player;
 * users can flip mains and crosses with one tap in StringJobForm.
 */
export const HYBRID_PACKS: HybridPack[] = [
  {
    id: 'solinco-hyper-con',
    brand: 'Solinco',
    name: 'Hyper-Con',
    mains: { brand: 'Solinco', model: 'Confidential', gauge: '1.20 mm' },
    crosses: { brand: 'Solinco', model: 'Hyper-G Diamond Rough', gauge: '1.20 mm' },
  },
  {
    id: 'solinco-hyper-mach-bd',
    brand: 'Solinco',
    name: 'Hyper-Mach BD',
    mains: { brand: 'Solinco', model: 'Mach-10', gauge: '1.20 mm' },
    crosses: { brand: 'Solinco', model: 'Hyper-G Round', gauge: '1.20 mm' },
  },
];

export const racquetBrands = (): string[] => Object.keys(RACQUET_CATALOG);
export const racquetModels = (brand: string): string[] =>
  [...(RACQUET_CATALOG[brand] ?? [])].sort((a, b) => a.localeCompare(b));
export const stringBrands = (): string[] => Object.keys(STRING_CATALOG);
export const stringModels = (brand: string): StringModel[] => STRING_CATALOG[brand] ?? [];

/** String brands that offer at least one model in the given category (or all brands when empty). */
export function stringBrandsForType(type?: StringType | ''): string[] {
  if (!type) return stringBrands();
  return stringBrands().filter((brand) => stringModels(brand).some((m) => m.type === type));
}

/** String models for a brand filtered by category and sorted alphabetically. */
export function stringModelsForType(brand: string, type?: StringType | ''): StringModel[] {
  const list = stringModels(brand);
  const filtered = type ? list.filter((m) => m.type === type) : list;
  return [...filtered].sort((a, b) => a.model.localeCompare(b.model));
}

export interface StringModelGroup {
  type: StringType;
  label: string;
  models: StringModel[];
}

/** String models for a brand grouped by string type, sorted alphabetically inside each group. */
export function stringModelsByType(brand: string): StringModelGroup[] {
  const list = stringModels(brand);
  if (list.length === 0) return [];
  const out: StringModelGroup[] = [];
  for (const t of STRING_TYPES) {
    const models = list.filter((m) => m.type === t.value).sort((a, b) => a.model.localeCompare(b.model));
    if (models.length > 0) out.push({ type: t.value, label: t.label, models });
  }
  return out;
}

export function stringTypeOf(brand: string, model: string): StringType | null {
  return stringModels(brand).find((m) => m.model === model)?.type ?? null;
}

export function stringGauges(brand: string, model: string): string[] {
  return stringModels(brand).find((m) => m.model === model)?.gauges ?? [];
}

/** Catalog list plus the saved value, so older free-text records still show in the select. */
export function withCurrent(options: string[], current: string): string[] {
  return current && !options.includes(current) ? [current, ...options] : options;
}

export function racquetTitle(r: { name: string; brand: string; model: string }): string {
  return r.brand && r.model ? `${r.brand} ${r.model}` : r.name || r.brand || r.model || 'Racquet';
}

/** Nickname to show under the title, if it differs from brand + model. */
export function racquetNickname(r: { name: string; brand: string; model: string }): string {
  const title = racquetTitle(r);
  return r.name && r.name !== title ? r.name : '';
}

export function stringNames(job: StringJob): { mains: string; crosses: string } {
  const side = (brand?: string, model?: string, name?: string) =>
    brand && model ? `${brand} ${model}` : (name ?? '');
  return {
    mains: side(job.mainsBrand, job.mainsModel, job.mainsName),
    crosses: side(job.crossesBrand, job.crossesModel, job.crossesName),
  };
}

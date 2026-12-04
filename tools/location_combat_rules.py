"""Reviewed scope exceptions; facts are backed by retained revisioned pages.

An area with mixed rooms is not a blanket multi-combat planning assumption.
Rules for an individual creature override the area's general description.
"""
RULES = []


def rule(names, mode, note='', source=None, creatures=None, label=None):
    for name in names.split('|'):
        RULES.append(dict(location=name, mode=mode, note=note, source=source or name, creatures=creatures, label=label))


for name in ['Abyssal Area', 'Brimhaven Dungeon', 'Brine Rat Cavern', 'Chasm of Fire',
             'Corsair Cove Dungeon', 'Crandor and Karamja Dungeon', 'Deep Wilderness Dungeon',
             'Deepfin Mine', 'Dorgesh-Kaan South Dungeon', "Giants' Den", 'Iorwerth Dungeon',
             'Isle of Souls Dungeon', 'Karuulm Slayer Dungeon', 'Kurask Lair', 'Lava Maze Dungeon',
             'Lizardman Caves', 'Magic axe hut', 'Miscellania and Etceteria dungeon', 'Ogre Enclave',
             'Neypotzli',
             "Pirates' Hideout", "Rashiliyia's Tomb", 'Sisterhood Sanctuary', 'Taverley Dungeon',
             'Waterfall Dungeon', 'Witchaven Dungeon', 'Ynysdail Cavern']:
    rule(name, 'single', 'The reviewed dungeon/building is single-way combat. Cannon permission is a separate rule.')

for name in ["Callisto's Den", "Vet'ion's Rest", 'Silk Chasm', 'Scorpia', 'Scorpion Pit',
             'Lava Dragon Isle', "Dark Warriors' Fortress", "Buccaneers' Laboratory",
             'Shayzien Crypts', 'Settlement Ruins', 'Wilderness God Wars Dungeon',
             'Kalphite Cave', 'King Black Dragon Lair', 'Meiyerditch Laboratories', 'Varrock Sewers']:
    rule(name, 'multi', 'The listed combat area is multi-combat; this does not establish spawn density or cannon permission.')

rule('Lighthouse', 'multi', 'The dagannoth dungeon is multi-combat; this describes the monster area, not the tower upstairs.')
rule('Wilderness Slayer Cave', 'multi', 'The cave’s listed monster sections are multi-combat; Wilderness PvP risk remains separate.')
rule('God Wars Dungeon|Kalphite Lair|Mor Ul Rek|Ranging Guild|Woodcutting Guild|Piscatoris Fishing Colony|Ape Atoll',
     'multi', 'Listed as a multi-combat area in the retained combat-area reference.', source='Multicombat area')
rule('White Wolf Mountain', 'multi', 'The listed mountain monster areas are multi-combat; the underground lair is a separate location.', source='Multicombat area')
rule('Rogues\' Castle', 'multi', 'The castle’s listed combat area is multi-combat; Wilderness PvP risk remains.', source='Multicombat area')
rule('Canifis', 'single', 'The transformed townsfolk are in single-way combat. The rooftop/closed-door cannon method works by keeping the player out of direct combat; it does not make the street multi.', source='Werewolf', creatures=['werewolf'])
rule('Lunar Isle', 'multi', 'The ordinary Suqah task area is multi-combat. This does not describe the caged ship spawn.', source='Slayer training', creatures=['suqah'])
rule('Ice Troll Caves', 'multi', 'The quest cave is multi-combat; cannon placement remains prohibited.')
rule('Trollweiss Dungeon', 'multi', 'The retained change record confirms the conversion to multi-combat in 2024.')
rule("Hunter's End|Skeletal Tomb|Web Chasm|Revenant Caves|Wilderness Agility Course", 'singles-plus',
     'Singles-plus: another player can interrupt NPC combat. This is not a multi-target NPC area.', source='Singles-plus combat')

rule('Catacombs of Kourend', 'mixed', 'Ordinary chambers are multi-combat; the brutal-dragon section is singles.')
rule('Catacombs of Kourend', 'multi', 'This creature is in the ordinary multi-combat chambers; brutal dragons are a separate singles exception.', creatures=['*'])
rule('Catacombs of Kourend', 'single', 'Brutal dragons occupy the singles section, not the ordinary multi-combat chambers.',
     creatures=['brutal-blue-dragon', 'brutal-red-dragon', 'brutal-black-dragon'])
rule("Jormungand's Prison", 'mixed', 'Dagannoths are multi-combat; the basilisk and knight rooms are singles.')
rule("Jormungand's Prison", 'single', 'Basilisk/knight rooms are single-way combat.', creatures=['basilisk', 'basilisk-knight'])
rule("Jormungand's Prison", 'multi', 'The dagannoth rooms are multi-combat; this does not apply to the basilisk rooms.', creatures=['dagannoth'])
rule('Slayer Tower', 'mixed', 'Ordinary floors and basement are singles; the rooftop boss arena differs.', source='Slayer task/Gargoyles')
rule('Slayer Tower', 'single', 'Ordinary Slayer spawns are on the single-combat floors/basement, not the rooftop boss arena.', source='Slayer task/Gargoyles', creatures=['*'])
rule('Stronghold of Security', 'mixed', 'The first floor (Vault of War) is multi; the other three floors are singles.')
rule('Stronghold of Security', 'multi', 'These creatures are on the first floor, Vault of War.', creatures=['minotaur','goblin','wolf'])
rule('Stronghold of Security', 'single', 'These creatures occupy the lower single-combat floors.', creatures=['ankou','catablepon','flesh-crawler','ghost','scorpion','skeleton','spider','giant-spider','zombie'])
rule('Asgarnian Ice Dungeon', 'mixed', 'The western ice-giant area is multi-combat; do not apply that to every monster room.')
rule('Asgarnian Ice Dungeon', 'mixed', 'Ice giants occur in different sections; the western group is multi-combat.', creatures=['ice-giant'])
rule('Gryphon Caves', 'mixed', 'The southern/south-western rooms are multi; the other rooms are singles. This applies to both eastern and western caves.')
rule('Stalker Den', 'mixed', 'South-western sections are multi; the south-eastern and northern caves are singles.')
rule('Crash Site Cavern', 'mixed', 'Single- and multi-combat gorilla sections both exist. Check which side of the archway you use.')
rule('Morytania Spider Cave', 'mixed', 'The northern task-only room is singles; the other ordinary araxyte rooms are multi.')
rule('Charred Dungeon', 'mixed', 'Most of the dungeon is multi; the lava-strykewyrm area is an exception.')
rule('Charred Dungeon', 'multi', 'The listed creature uses the ordinary multi-combat section.', creatures=['*'])
rule('Charred Dungeon', 'single', 'The lava-strykewyrm section is excluded from the ordinary multi-combat area.', creatures=['lava-strykewyrm'])
rule('Forthos Dungeon', 'mixed', 'The Spider’s Den is multi; the dungeon has other sections with different combat rules.')
rule('Forthos Dungeon', 'multi', 'Temple spiders occupy the multi-combat Spider’s Den.', creatures=['temple-spider'])
rule('Smoke Dungeon', 'mixed', 'The western task-only dust-devil room is multi. The ordinary dungeon is singles; select the exact room before assuming area damage.')
rule('Lizardman Canyon', 'mixed', 'The eastern canyon includes a central single-combat section; the remaining sections are multi.')
rule('Waterbirth Island Dungeon', 'mixed', 'The entrance is singles; the deeper dagannoth area is multi.', source='Slayer task/Dagannoth')
rule('Isle of Souls', 'mixed', 'The island is singles except for a small northern bird area.')
rule("Wizards' Tower", 'mixed', 'The tower is multi except for the basement.')
rule('Ancient Guthixian Temple', 'special', 'Tormented-demon rooms allow one, two or three demons under special engagement rules; this is not ordinary multi-combat.')
rule('Tonali Cavern|Crypt of Tonali', 'mixed', 'The Moon and Sun chambers are multi-combat. The central crypt is a different area.', source='Tonali Cavern')
rule('Tonali Cavern|Crypt of Tonali', 'multi', 'The named Moon/Sun chamber is explicitly reviewed as multi-combat. Southern chambers are separate.', source='Tonali Cavern', creatures=['grimy-lizard','earthen-nagua'], label=r'Moon Chamber|Sun Chamber')
rule('Shellbane Gryphon Cave', 'special', 'The entrance cave is multi, but the boss fight is a solo instance; do not infer multiple simultaneous boss targets.')
rule('Shellbane Gryphon Cave', 'single', 'The Shellbane boss room is a solo encounter; the surrounding cave’s multi flag does not describe it.', source='Slayer task/Gryphons', creatures=['shellbane-gryphon'])
rule('Fremennik Isles', 'multi', 'The listed ice-troll combat area north of Jatizso/Neitiznot is multi.', creatures=['ice-troll-runt'])
rule('Shade Catacombs|Shaman Caves|Barrows', 'single',
     'Single-way combat. Summoned/quest attackers have specific exceptions; those do not turn the room into an ordinary multi-target farming area.', source='Single-way combat')
rule('Underground Pass (dungeon)', 'special', 'Kalrag’s spiders have a special multiple-attacker exception in a single-way room. Other quest sections cannot be assigned one blanket combat flag.', source='Single-way combat')
rule('Outer Fortis', 'single', 'The listed sand-crab area is explicitly single-way combat.', source='Sand Crab', creatures=['sand-crab'])
rule("Tarn's Lair", 'multi', 'The terror-dog room is multi-combat; other labyrinth rooms and traps are separate.', source='Terror dog', creatures=['terror-dog'])
rule('Abyssal Nexus', 'special', 'The Sire arena is multi-combat but the boss is solo-only. Do not assume multiple simultaneous boss targets.', source='Abyssal Sire', creatures=['abyssal-sire'])
rule('Ice Path|Trollweiss Mountain|Settlement Ruins|Weiss', 'multi', 'The listed ice-wolf combat area is multi-combat; nearby fenced/safespot routes differ.', source='Ice wolf', creatures=['ice-wolf'])
rule('Port Phasmatys|Slepe|Haunted Woods', 'multi', 'Swamp crabs occupy the multi-combat coastal/path sections; this does not describe the entire town or forest.', source='Swamp Crab', creatures=['swamp-crab'])

# Second pass: correctly named specialist task pages and explicit task tips.
rule('Fremennik Slayer Dungeon', 'single', 'The listed cockatrice/rockslug rooms are explicitly described as single-way combat.', source='Slayer reward point', creatures=['cockatrice','rockslug'])
rule('Lumbridge Swamp Caves', 'single', 'The wall-beast route is explicitly single-way combat; the light/head-protection requirements are separate.', source='Slayer reward point', creatures=['wall-beast'])
rule('Avium Savannah', 'multi', 'The southern-coast sand-crab task area is multi-combat.', source='Slayer reward point', creatures=['sand-crab'], label='southern coast')
rule('Mudskipper Point', 'single', 'The mogre task area is explicitly single-way combat.', source='Slayer reward point', creatures=['mogre'])
rule('Stonecutter Outpost', 'multi', 'The scorpions south-west of the outpost are in the reviewed multi-combat task spot.', source='Slayer reward point', creatures=['scorpion'], label='south-west')
rule('Isle of Souls', 'single', 'The pyrefiend task area is singles; the island’s northern multi-combat bird patch does not describe it.', source='Slayer reward point', creatures=['pyrefiend'])
rule('Stalker Den', 'multi', 'The ancient-zygomite spawn is explicitly listed as multi-combat; the stalker rooms elsewhere still vary.', source='Slayer task/Zygomites', creatures=['ancient-zygomite'])
rule('Tonali Cavern', 'single', 'The middle/bottom Southern Cavern nagua rooms are single-way; the Sun Chamber is the separate multi-combat option.', source='Slayer task/Lesser Nagua', creatures=['earthen-nagua'], label='Southern Cavern')
rule('Temple of Ikov (dungeon)', 'multi', 'The listed lesser-demon room is multi-combat; this does not establish the other temple rooms.', source='Slayer task/Lesser demon', creatures=['lesser-demon'])
rule('Ruins of Tapoyauik', 'special', 'Amoxliatl is a solo-instanced boss. The nearby frost-nagua table does not establish the boss room’s ordinary combat flag or multiple boss targets.', source='Amoxliatl', creatures=['amoxliatl'])

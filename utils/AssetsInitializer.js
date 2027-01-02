var assetsMng = new AssetsManager();
        assetsMng.loadImage("hero", "assets/hero.png");
        assetsMng.loadImage("ultimateEruption", "assets/EruptionLayers.png");
        assetsMng.loadAudio("ultimateTime", "assets/time.ogg");
        assetsMng.loadImage("adventureDialogue", "font/dialogue.png");
        assetsMng.loadImage("lyraAdventurePortrait", "assets/lyra_adventure_portrait.png");
        assetsMng.loadImage("lyraAdventureFull", "assets/lyra_adventure_full.png");
        assetsMng.loadImage("lyraAdventureSword", "assets/lyra_adventure_sword.png");
        assetsMng.loadImage("treasureSword", "assets/espada.png");
        assetsMng.loadImage("treasureBody", "assets/tronco.png");
        assetsMng.loadImage("treasureBoots", "assets/botas.png");
        assetsMng.loadImage("treasureBracelet", "assets/bracelete.png");
        assetsMng.loadImage("treasureGrimoire", "assets/grimorio.png");
        assetsMng.loadImage("coin", "assets/coin.png?bmCoin=16");
        assetsMng.loadAudio("coin", "assets/coin.ogg");
        assetsMng.loadImage("hud", "assets/hud.png");
        assetsMng.loadImage("bluemoon", "assets/bluemoon.png");
        assetsMng.loadImage("mana", "assets/mana.png");
        assetsMng.loadImage("bruxa", "assets/bruxa.png");
        assetsMng.loadImage("bruxav2", "assets/bruxav2.png");
        assetsMng.loadImage("heart", "assets/heart.png");
        assetsMng.loadImage("heart2", "assets/heart2.png");
        assetsMng.loadImage("adventureConsumables", "assets/adventure-consumables.svg");
        assetsMng.loadImage("manaHeart", "assets/manaHeart.png");
        assetsMng.loadImage("dad", "assets/dad.png");
        assetsMng.loadImage("people", "assets/people.png");
        assetsMng.loadImage("flame", "assets/flame.png");
        assetsMng.loadImage("flame2", "assets/flame2.png");
        assetsMng.loadImage("object", "assets/object.png");
        assetsMng.loadImage("adventureSpikeFloor", "assets/floor.png");
        assetsMng.loadImage("cenario", "assets/cenario.png");
        assetsMng.loadImage("adventureArchitectureFortress", "assets/Inside_A4.png");
        assetsMng.loadImage("lava", "assets/lava.png");
        assetsMng.loadImage("adventureLavaOverlay", "assets/adventure-lava-overlay.png");
        assetsMng.loadImage("monster", "assets/monster.png");
        assetsMng.loadImage("adventureSkeletonFallen", "assets/adventure-skeleton-fallen.png");
        // BM_SLIME_VIEW_V1: o slime de monster.png em violeta, com o olho original (tests/adventure/slime.test.js confere).
        assetsMng.loadImage("adventureSlimeViolet", "assets/adventure-slime-violet.png");
        for (const [k, n] of [["Hop", "Jump1"], ["Split", "Poison"], ["Goo", "Water1"]]) assetsMng.loadAudio("slime" + k, `assets/${n}.ogg`);
        assetsMng.loadAudio("bones", "assets/bones.wav");
        assetsMng.loadImage("expressoes", "assets/expressoes.png");
        assetsMng.loadImage("explosion", "assets/explosion.png");
        assetsMng.loadAudio("explosion", "assets/explosion.mp3");
        assetsMng.loadImage("sword", "assets/sword.png");
        assetsMng.loadImage("crystal", "assets/crystal.png");
        assetsMng.loadImage("key_0", "assets/key_0.png");
        assetsMng.loadImage("key_1", "assets/key_1.png");
        assetsMng.loadImage("key_2", "assets/key_2.png");
        assetsMng.loadImage("key_3", "assets/key_3.png");
        assetsMng.loadImage("key_4", "assets/key_4.png");
        assetsMng.loadImage("key_5", "assets/key_5.png");
        assetsMng.loadImage("key_6", "assets/key_6.png");
        assetsMng.loadImage("key_7", "assets/key_7.png");
        assetsMng.loadImage("key_8", "assets/key_8.png");
        assetsMng.loadImage("key_9", "assets/key_9.png");
        assetsMng.loadImage("key_10", "assets/key_10.png");
        assetsMng.loadImage("key_11", "assets/key_11.png");
        assetsMng.loadImage("door_0", "assets/door_0.png");
        assetsMng.loadImage("door_1", "assets/door_1.png");
        assetsMng.loadImage("door_2", "assets/door_2.png");
        assetsMng.loadImage("door_3", "assets/door_3.png");
        assetsMng.loadImage("door_4", "assets/door_4.png");
        assetsMng.loadImage("door_5", "assets/door_5.png");
        assetsMng.loadImage("door_6", "assets/door_6.png");
        assetsMng.loadImage("door_7", "assets/door_7.png");
        assetsMng.loadImage("door_8", "assets/door_8.png");
        assetsMng.loadImage("door_9", "assets/door_9.png");
        assetsMng.loadImage("door_10", "assets/door_10.png");
        assetsMng.loadImage("door_11", "assets/door_11.png");
        assetsMng.loadImage("gear", "assets/gear.png");
        assetsMng.loadImage("dungeon", "assets/dungeon.png");
        assetsMng.loadImage("adventureStairs", "assets/dungeon b.png");
        assetsMng.loadImage("switch", "assets/switch.png");
        assetsMng.loadImage("chest", "assets/chest.png");
        assetsMng.loadAudio("chest", "assets/chest.ogg");
        assetsMng.loadImage("gargoyle", "assets/gargoyle.png");
        assetsMng.loadImage("box_false", "assets/box_false.png");
        assetsMng.loadImage("box_true", "assets/box_true.png");
// BM_RUNE_SEALS_V1
assetsMng.loadImage("runeBlockOff", "assets/runeblock_off.png");
assetsMng.loadImage("runeBlockOn", "assets/runeblock_on.png");
assetsMng.loadImage("runeSeal", "assets/runeseal.png");
        assetsMng.loadAudio("sword", "assets/sword.ogg");
        assetsMng.loadAudio("sword2", "assets/sword2.ogg");
        assetsMng.loadAudio("explosion", "assets/explosion.mp3");
        assetsMng.loadAudio("shot", "assets/fire.ogg");
        // BM_MAGIC_V1: magia carregada da Aventura.
        for (const n of ["tktk_Charge_1", "tktk_Wind_1", "tktk_Impact_46", "HitPhoton", "tktk_Buff_4"]) assetsMng.loadImage(n, `assets/${n}.png`);
        // BM_CONVERGENCE_V1: Convergência arcana; HitPhoton, tktk_Buff_4 e magicParry também são dela.
        for (const n of ["Holy3", "HitIce"]) assetsMng.loadImage(n, `assets/${n}.png`);
        for (const [k, n] of [["Start", "Saint2"], ["Salvo", "Ice1"], ["Impact", "Paralyze1"], ["Mana", "Bell3"], ["End", "Down1"]]) assetsMng.loadAudio("convergence" + k, `assets/${n}.ogg`);
        for (const n of ["Raise2", "Ice3", "Flash2", "Shot3", "Skill2", "Ice2", "Explosion1", "Evasion1", "Parry", "Cancel1", "Buzzer1"]) assetsMng.loadAudio("magic" + n, `assets/${n}.ogg`);
        assetsMng.loadAudio("damage", "assets/damage.ogg");
        assetsMng.loadAudio("fall", "assets/fall.ogg"); // BM_ABYSS_FALL_V2
        assetsMng.loadAudio("gameover", "assets/gameover.ogg");
        assetsMng.loadAudio("quest", "assets/quest.ogg");
        assetsMng.loadAudio("heal", "assets/heal.ogg");
        assetsMng.loadAudio("darkness", "assets/darkness.ogg");
        assetsMng.loadAudio("darkness2", "assets/darkness2.ogg");
        assetsMng.loadAudio("earth", "assets/earth.ogg");
        assetsMng.loadAudio("door", "assets/door.ogg");
        assetsMng.loadAudio("earth2", "assets/earth2.ogg");
        assetsMng.loadAudio("tema1", "assets/tema1.ogg")
        assetsMng.loadAudio("tema2", "assets/tema2.ogg")
        assetsMng.loadAudio("tema3", "assets/tema3.ogg")
        assetsMng.loadAudio("key", "assets/key.ogg")
        assetsMng.loadAudio("switchOn", "assets/switch.ogg")
        assetsMng.loadAudio("switchOn2", "assets/switch2.ogg")
        assetsMng.loadAudio("magic", "assets/magic.ogg");
// BM_RUNE_FX_V3
assetsMng.loadAudio("stoneslide", "assets/stoneslide.ogg");
assetsMng.loadAudio("runeon", "assets/runeon.ogg");
assetsMng.loadAudio("runeoff", "assets/runeoff.ogg");
assetsMng.loadAudio("runecomplete", "assets/runecomplete.ogg");
assetsMng.loadAudio("runereset", "assets/runereset.ogg");
        assetsMng.loadAudio("cancel", "assets/cancel.ogg")
        assetsMng.loadAudio("water", "assets/water.ogg")
        assetsMng.loadAudio("spike", "assets/spike.ogg")
        assetsMng.loadAudio("boss", "assets/boss.ogg")
assetsMng.loadImage("zombie", "assets/zombie.png");

assetsMng.loadAudio("sword3", "assets/sword3.ogg");

assetsMng.loadAudio("combatArenaMagic", "assets/magic.ogg");

assetsMng.loadImage("dungeonMapIcon", "assets/dungeon_map.png"); // BM_DUNGEON_MAP_V1

// BM_MAGIC_ASSETS_1A
assetsMng.loadImage("object2", "assets/object2.png");
assetsMng.loadAudio("bmMirrorFlash", "assets/flash.ogg");

assetsMng.loadAudio("bmMirrorReflect", "assets/runeoff.ogg");

assetsMng.loadAudio("bmMirrorImpact", "assets/reflection.ogg");

// BM_MIRROR_RECEIVER_2A
assetsMng.loadImage("bmMirrorReceiver", "assets/object.png");

// BM_MIRROR_COMPLETE_2B
assetsMng.loadAudio("bmMirrorComplete", "assets/runecomplete.ogg");

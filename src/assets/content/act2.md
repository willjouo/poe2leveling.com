# Vastriri Outskirts

npc
kill: Kill [boss:Rathbreaker]
tp

# Camp

npc
exit: Enter The Adura Caravan
npc
travel: Travel to [zone:Mawdun Quarry]

# Mawdun Quarry

exit: Enter [zone:Mawdun Mines] (follow checkpoints)

# Mawdun Mines

kill: Kill [boss:Rudja]
npc
tp

# Caravan

npc: Talk to NPC near the desert map
travel: Travel to [zone:Halani Gates]
npc: Exit to talk to NPC near gates
npc: Enter Caravan and talk to NPCs near desert map
travel: Travel to [zone:Traitor's Passage]
npc

# Traitor's Passage

kill: Kill [boss:Basala] (near papers)
loot: Loot the [entity:Bell Chest], in a dead end with gold on ground
exit: Enter [zone:Halini Gates] (follow the stairs up)

# Halini Gates

kill,opt: Kill the boss in the middle near checkpoint
kill: Kill [boss:Jamanra]
exit: Take the stairs and go to the bottom right to the checkpoint
tp

# Caravan

npc
travel: Trial of Sekhemas, take waypoint and do the trial if you can
npc
travel: Travel to [zone:Mastodon Badlands]

# Mastodon Badlands

loot,opt: Loot the [entity:Shrine of Bones] (near a checkpoint)
exit,l0.3: Enter the [zone:Lightless Passage], find the [entity:Well of Souls], take waypoint and tp back
exit: Enter [zone:Bone Pits]

# Bone Pits

loot: Kill mobs until you get a relic
kill: Kill and loot the boss
tp

# Caravan

npc
travel: Travel to [zone:Keth]

# Keth

loot: Kill mobs until you get a relic
kill: Kill Kabala in the middle
exit: Enter Lost City

# Lost City

kill,opt: Kill scarabee
loot,opt: Loot the tomb near a checkpoint
exit: Enter Buried Shrines

# Buried Shrines

loot,opt: Loot the sarcophage (loot uncut support gem)
loot,opt: Make the offering event (loot a chosen ring type)
exit: Enter the Heart of Keth

# The Heart of Keth

kill: Kill the boss
npc: Talk to NPC behind the boss, loot the item and talk again
tp

# Caravan

npc: Talk to Zarka
travel: Travel to Valley of Titans

# Valley of Titans

loot: Find 3 ancient seals
loot: Find the medallion and place the two relics from earlier
exit: Enter Titan Grotto

# Titan Grotto

kill: Kill the boss
tp

# Caravan

npc: Talk to Zarka, then Asala
travel: Travel to Sandstorm / Hilani Gates / Traitor's Passage
loot: Use the item at the front of the caravan
travel: Travel to Deshar (on the right)
npc: Talk to Shambrin
exit: Enter Deshar

# Deshar

kill,opt: Kill a boss on the edge of the map (loot a trial)
loot: Find a corpse, generally outside near a tower
exit: Enter the Path of Mourning

# The Path of Mourning

exit: Enter the Spires of Deshar

# The Spires of Deshar

loot: Use the shrine (+10% lightning buff)
kill: Kill the boss
tp

# Caravan

npc
travel: Travel to Dreadnought

# Dreadnought

exit: Enter Dreadnought Vanguard

# Dreadnought Vanguard

kill: Kill Jamara, The Abomination
tp

# Caravan

npc: Exit the caravan on top left to talk to the Hooded One
npc: Talk to Asala
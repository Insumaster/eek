'use strict';
// Start page, save slots, new game, "?" help (How to play, Tips, Updates, Privacy, About us)
// and What's new – laid out like the other PIXEL GAMES by EEK titles.

// ---------- content ----------
// Version history shown under ? > Updates. Newest first.
// "short" = the What's new box after an update, "items" = the full list.
const UPDATES = [
  {
    version: 'beta 0.47', date: '2026-12-31',
    short: ['🏘️ New houses, trees and offices in every landscape', '📋 Tax and upkeep: the first four years are free', '🚂 Fixed: trains that locked each other at stations'],
    items: [
      '🏘️ 17 new kinds of houses in the towns, from bungalows and shop houses to glass towers',
      '🏡 Houses of their own in every landscape: thatched cottages, snowy log cabins, boathouses, straw huts, clay houses with domes and five new towers',
      '🌳 Trees along many town streets, of kinds that grow in the landscape: limes, birches, firs, palms, olives and more',
      '🏢 New looks for the head office (all 11 steps) and the offices (all 5), with cars parked in their bays',
      '🚕 15 kinds of car that change with the years. They drive a little slower, turn softly at crossings and queue behind buses, trams, trucks and each other',
      '📋 Tax and upkeep: the first four years are free, then you pay a little every month – 25% tax on last year’s profit, upkeep for track and train stations, and harbour and airport fees. Buses, trams and trucks pay no upkeep. See the new box in 💰 Finances',
      '🚢 Tap a boat or a plane on the map to see where it is going and how much it carries',
      '🎯 Tap a station or stop and the map moves so it stands in the middle above its page – never hidden behind it',
      '💬 Messages that stay a while have a ✕ to close them, and messages about a vehicle, a boat or a station have a ➜ that takes you there',
      '🚂 Trains turn round at the platform and no longer inside an X-over: two trains at a station do not lock each other any more. Trains that still wait for each other are let through after a few days',
      '🚧 Fixed: a train standing still near a level crossing could keep the barriers down for months',
      '🍎 Fixed: trucks with a fridge body can deliver apples and food to a market square, and food to a department store. If a truck has the wrong body, the game says which one to choose',
      '🔷 Fixed: the blue fence along the railway goes on past X-overs and switches',
      '🛠️ Fixed: a warning that no station takes the goods came up for no reason',
      '🏢 Fixed: the cars at the head office showed through the building when the map was turned',
      '⚡ The map is drawn in a faster way, so all the new things do not slow older phones down',
    ],
  },
  {
    version: 'beta 0.46', date: '2026-12-28',
    short: ['⚡ A much smoother map on older phones', '⚓ Boats load straight from industries by the harbour', '💾 Fixed: the game sometimes was not saved'],
    items: [
      '⚡ The map runs much smoother on older phones, most of all zoomed out',
      '🚗 Town traffic thins out as you zoom out and is gone far out – your own vehicles always show',
      '⚓ Freight harbours work like freight stations: boats load straight from industries within 4 tiles and deliver straight to industries and houses there. Trains and trucks are only needed for places further away',
      '🔗 The town page has buttons to its market square, department store and the factories nearby that take goods – the map moves there too – and their pages have a button back to the town',
      '🛍️ Tap a market square or a department store to see what it takes, how much came last month and this month, and how many of your trucks stop there',
      '👻 The market square and the department store stay visible when houses and trees are see-through, so you can see where trucks deliver',
      '🏘️ Towns only build next to their own houses and passenger stations – no more houses by a lonely road at a farm further off',
      '🌐 All six other languages checked page by page: goods, factories, depots, lists, signs on the map and pop-up messages are now translated, and changing language leaves no old texts behind',
      '🛠️ Fixed: a train could change its mind between two equally good ways for ever – it stood still at a red signal for over a year and slowed the whole game down',
      '💾 Fixed: the game could not be saved while two buses or trucks waited for each other, so the latest time played could be lost. If a save ever fails now, the game tells you',
      '🛠️ Fixed: the news box has proper spacing on older Android',
    ],
  },
  {
    version: 'beta 0.45', date: '2026-12-23',
    short: ['🏢 Fixed: rivals that never built anything'],
    items: [
      '🛠️ Fixed: a rival could sit for years without building anything when the industries on its land were far apart. It now builds longer truck routes too, and a rival that is stuck in your game gets going by itself',
      '🏢 New rivals pick better land, with industries that fit together close by',
    ],
  },
  {
    version: 'beta 0.44', date: '2026-12-22',
    short: ['🛍️ Trucks to the market square and department store', '🚇 Add metro stations in the middle of a line', '⛴️ Boats: a real boat depot, services and full loads'],
    items: [
      '🛍️ Trucks can drive straight to a town\'s market square (apples, food, grain) or department store (goods, food) – tap the building as a stop, no goods yard needed. Full pay up to 150 / 250 a month, half for more, and a supplied town grows a little faster',
      '🚇 Metro: Add station puts a new station where it adds the least tunnel – between two stations or at an end, on ring lines too. The trains keep running',
      '🚇 A new metro station asks for its name and suggests the name of the station, ferry terminal, harbour or airport right beside it. A metro station holds at most 300 waiting people, and the depot track joins the line where it passes nearest',
      '🚉 Train stations grow when you connect other kinds of stations to them: a curved glass roof and houses along the sides. Connected stations share one limit for waiting people: 500 to 650 by how many kinds',
      '⛴️ Boats are paid for every tile they sail (at least 48), go for a service by themselves, can wait for a full load, never sail empty, and can change route or cargo without being sold',
      '⚓ The boat depot works almost like the train depot: choose boat, cargo and the two harbours in a list or on the map, with distance, days and income per trip',
      '⚡ Electric trains crackle with sparks at the pantograph while they run',
      '📋 Your vehicles shows a small picture of each vehicle in front of its name',
      '☰ A tidier menu in three groups; the 📰 newspaper has moved to 🏢 Your company, next to Goods',
      '👥 Staff: the hire section sits right under the assistant',
      '↩️ Undo takes back the last 3 builds; underground numbers are no longer hidden behind names',
      '🛠️ Fixed: the map could get stuck in zoom on iPhone. The propeller plane link goes to the right page',
    ],
  },
  {
    version: 'beta 0.43', date: '2026-12-16',
    short: ['🚇 Metro: trains under your big cities', '⚡ Much faster with many trains', '🎮 More games: our other released games'],
    items: [
      '🚇 Metro: in a big city (4,000 people, or towns grown together with 6,000) you can build metro stations and a depot, dig lines underground and run metro trains. You find it under Trains → Metro',
      '🗺️ Metro lines are on the line map and in the line list. Two new badges, a Metro chapter in How to play, and Auto-renew also replaces old metro trains',
      '⚡ The game runs much faster with many trains, above all on older phones',
      '📱 The game now starts on phones with an old Android System WebView, and icons the phone does not have are shown as similar ones',
      '⛰️ Tunnels for trains and roads have a new icon, and the menu Depots & more is now called Depots',
      '🎮 More games: a new page under ? with our other released games – first out is Pixel Football Manager',
      '💚 About us has a new text: our idea, our promise and how to reach us',
      '🌐 Small language fixes: land permits, the newspaper, contract dates, the import box and German dates are now translated',
      '🗺️ The line map has no more LAKE, SEA and RIVER labels – the blue shows the water',
    ],
  },
  {
    version: 'beta 0.42', date: '2026-12-10',
    short: ['🌐 The whole game in Swedish, German, Spanish, French, Japanese and Chinese', '🧵 Stations show the lines that stop there', '🔗 Stations close together share one queue'],
    items: [
      '🌐 The whole game is now translated: Swedish, German, Spanish, French, Japanese and Chinese (☰ → 🌐 Language). Dates and the line map follow your language',
      '🧵 Tap a station to see the lines that stop there: colour, name, number of vehicles, where they go and the profit this year. Tap a line to see it on the map',
      '🔗 Connected stations: your train stations, bus stops and tram stops with at most one tile between them share one queue. +10% passengers for each extra part (up to 50%), +5% for each town you can go straight to (up to 30%)',
      '🚉 Passenger train stations hold at most 400 waiting (was 600) and bus centrals 300 (was 400). Freight stations and goods yards still hold 600',
    ],
  },
  {
    version: 'beta 0.41', date: '2026-12-03',
    short: ['🏢 Rivals build passenger railways – and a second rival comes', '🏬 Small offices give room for more staff', '🗂️ Your assistant now looks for staff and tells you who to hire'],
    items: [
      '🗂️ Staff: ask your assistant to find staff (👥 Staff). After 70, 50 or 30 days (by the assistant\'s level) 3–5 people come for the jobs you need most, with a tip on who to hire – e.g. a Land Manager when you near the vehicle limit. A better assistant finds more and better people. In a new game the first tip is a Land Manager',
      '💶 Staff only when the company can carry them: at least 20 vehicles, and an income last year of at least 10 times what the staff cost a year',
      '🏢 The rival builds passenger railways between its towns: stations, track, a depot and a train of at least 4 coaches (Easy 1, Normal 2, Hard 3 lines, from 1935)',
      '🏢 More rivals: a second rival comes when you own half the island, and a new one comes 1.5–2.5 years after you buy one out. Each has its own land, colour, office, trucks and trains',
      '🏢 Companies (☰ menu) lists every rival with its own Buy out button; buying one gives you only its things',
      '🏬 Small offices on the island: one when you own half the island, one at 75 %, and every rival you buy out gives you its office. Each office gives room for one more member of staff',
      '🎓 Level 4: every office beyond the 7 jobs lets one manager take a 4th course',
      '🏠 Head office: one more step for every 2 pieces of land you buy',
      '🧹 The admin button (!) is gone from the title screen',
      '🐞 Fixed: the Companies page crashed on the island; the locked head office button showed odd text',
    ],
  },
  {
    version: 'beta 0.40', date: '2026-12-01',
    short: ['🧪 First test version on Google Play – thank you for testing!', '📝 Send feedback from the ☰ menu', '📦 Export and 📥 import your game', '🎓 The guide now shows your first train too'],
    items: [
      '📱 Ready for Google Play: Android 16 (targetSdk 36), new back gesture',
      '🎓 The first-time guide goes on after the bus line: your first train, step by step',
      '🛟 If something goes wrong the game is saved at once, with a Send feedback button',
      '📦 ☰ → Export game / 📥 Import game: move a company to another phone or keep a copy',
      '📝 ☰ → Send feedback: opens a mail with the version, phone and last errors filled in',
      '🛒 Store prepared for 1.0 (store.js): locked landscapes show 🔒 €1.99, more land needs the Whole island pack (€4.99), Everything €9.99. Off in the beta (SHOP_OPEN = false) – everything is open',
    ],
  },
  {
    version: 'alpha 0.39', date: '2026-11-26',
    short: ['⭐ Stations get a 1–5 star rating – good service brings more passengers and cargo'],
    items: [
      '⭐ Stations get a 1–5 star rating: frequent pickups, little left waiting and young vehicles raise it; more stars bring more passengers and cargo (−50% to +20%). Shown in the station panel with tips',
    ],
  },
  {
    version: 'alpha 0.38', date: '2026-11-22',
    short: ['🗺️ Buses and Trams have their own buttons on the line map', '🚏 Fewer can wait at bus and tram stops', '💡 Crowd pop-ups stay away when Tips are Off'],
    items: [
      '💡 "Passengers crowd / piles up" pop-ups now stay away when Tips are Off',
      '🚏 Bus stops hold at most 120 waiting and tram stops 200 (stations still 600)',
      '🗺️ Line map: Buses and Trams are now separate buttons',
    ],
  },
  {
    version: 'alpha 0.37', date: '2026-11-20',
    short: ['🚦 Trains no longer lock each other at an X-over'],
    items: [
      '🚦 Fixed: trains could lock each other at an X-over for ever. A train that picks a new way at a red light now checks that way first, and when trains have waited for each other for 20 days the one that waited longest squeezes past.',
    ],
  },
  {
    version: 'alpha 0.36', date: '2026-11-20',
    short: ['🛠️ Trains no longer stuck on the way to a depot', '💡 Tips can be switched off', '🏷️ Short station names at industries', '🗺️ Line map in three sizes'],
    items: [
      '🔧 For the developer: the game on the phone can be looked into from a computer (WebView debugging), to find why trains get stuck.',
      '🛠️ Fixed: a train (or bus/truck) sent for repair to a depot it cannot reach stood still for ever. Now it goes to another depot it can reach – or the repair is cancelled and it goes back to its route, with a message.',
      '💡 Tips can be switched off (☰ → 💡 Tips): no hints when you pick a tool, and no "not grown" or auto-renew reminders. Warnings still show.',
      '🏷️ Shorter station names at industries: the town and one word – Rimini Forest, Rimini Apples, Lucca Steel – with no Freight Yard at the end. Old stations are shown short on the line map too.',
      '📥 The JPG legend is grouped: each kind you picked (🚌 Buses & trams, 🚆 Passenger trains …) with its lines under it. Kinds with no lines are left out.',
      '🗺️ Line map in three sizes: Small, Medium and Large.',
    ],
  },
  {
    version: 'alpha 0.35', date: '2026-11-18',
    short: ['🗺️ Pick the kinds you want on the line map', '🚚 Lines side by side all the way', '📥 JPGs named by date and time'],
    items: [
      '📥 The JPG file name starts with the date and time (e.g. 2026-11-18_23-41-05-Line-map-…), so a new picture never replaces an old one.',
      '🛠️ Save as JPG now says on the page that the picture is saved (it was saved before, but you could not see it).',
      '🗺️ Line map: no more All button – tap the kinds (buses, trains, trucks, boats, planes…) on and off to show just the ones you want. The JPG shows your choice.',
      '🗺️ Line map: lines also lie side by side where they only share part of the way (going to different stations), e.g. truck routes into the same industry.',
    ],
  },
  {
    version: 'alpha 0.34', date: '2026-11-18',
    short: ['📥 Save the line map as a JPG', '🗺️ Straight boat lines, lines side by side', '⏸ Pause stays when you look at a page'],
    items: [
      '🛠️ Fixed: a paused game started again after you looked at a page (Your company and the others) – now it stays paused.',
      '🗺️ Line map: lines on the same stretch lie side by side with a small gap (none hides behind another), and get thinner when there are many, so they always fit into the station.',
      '📥 Line map: Save as JPG – the map as you see it (tab, picked line, size) with your company name, the date and the lines. On the phone it goes to Pictures/Pixel Transport Company.',
      '🗺️ Line map: a boat line looks the same on the small and the big map – no spikes or kinks at the harbours.',
      '🗺️ Line map: boat lines are drawn straight, metro style (straight and 45° pieces), and lines on the same water run neatly side by side.',
    ],
  },
  {
    version: 'alpha 0.33', date: '2026-11-18',
    short: ['🌉 Ships sail under bridges', '🗺️ Dashed boat lines, dotted flights', '🚏 Bus stops square only by a train', '🔗 One line, wherever a vehicle starts'],
    items: [
      '🗺️ Line map: flights are drawn as dotted lines.',
      '🗺️ Line map: boat lines are dashed, and boats sharing water run side by side.',
      '🗺️ Line map: bus and tram stops are round – square only where you can change to a train.',
      '🗺️ Vehicles on the same round of stops make one line, wherever each one starts and whichever way it goes.',
      '🌉 A ship sailing under a bridge is now drawn under it, not on top of the deck.',
    ],
  },
  {
    version: 'alpha 0.32', date: '2026-11-18',
    short: ['🚢 Big ships crawl through ↔ canals', '🗺️ Boat lines follow the water on the line map', '📊 The Goods page opens again'],
    items: [
      '🛠️ Fixed: 📊 Goods on the head office page did nothing – it opens as a page of its own now.',
      '🗺️ Line map: every station name in the same bold type.',
      '🗺️ Line map: boat lines follow their real way over the water instead of a straight line over land.',
      '🚢 Big ships can now go through ↔ two-way canals too – but very slowly (4 times slower there). Small boats keep full speed.',
    ],
  },
  {
    version: 'alpha 0.31', date: '2026-11-18',
    short: ['🛠️ The line map shows emoji again', '🗺️ Station names stay inside the map', '⚓ Harbours a ship cannot reach are greyed out'],
    items: [
      '⚓ Harbours a ship cannot reach are greyed out in the list, with the reason: ⛔ No water route, or ⛔ Too big for ↔ canals.',
      '🛠️ Fixed: the line map showed broken symbols instead of emoji.',
      '🗺️ Line map: names never go outside the map edge, and Freight is shortened to Fr.',
    ],
  },
  {
    version: 'alpha 0.30', date: '2026-11-18',
    short: ['⛏️ Clearer canal corners', '🌊 Canals by a lake become open water', '🔧 Depots are turned when built', '🗺️ A tidier line map'],
    items: [
      '🗺️ Line map: station names sit above or below (never on a line), and are shorter: Central → C., Station → St. and so on.',
      '🗺️ Line map: every station is a small ring, and where lines meet (a change) it is a square.',
      '🔧 A train depot is turned when you build it (↻ Turn, then ✓ Done), as with stations – the turn button is gone from the depot itself.',
      '⛏️ Canal corners: a one-way canal shows one arrow coming in and one turning off to the side; a two-way canal\'s dashed line bends round the corner.',
      '🌊 A canal dug by a lake or the sea (water on 3 sides) becomes open water: no arrows or middle line, boats go any way.',
    ],
  },
  {
    version: 'alpha 0.29', date: '2026-11-18',
    short: ['👥 More job applicants – all with their own faces', '🚢 Boat lines never sail over land', '🏝️ New tool: Fill in canals and shore'],
    items: [
      '🏝️ Fill in (⚓ Ports → ⛏️ Canals): turn water into land. A canal you dug can be filled in anywhere; lakes, rivers and the sea only one tile out from the shore – further out it says it is too deep.',
      '🚢 A boat line with no water all the way between its harbours no longer sails over land: it waits, says why (dig a ⛏️ canal or sell it) and is drawn dashed in red on the line map.',
      '👥 More people to choose from when you hire: 3 applicants for each job (4 with a level-2 assistant, 5 at level 3).',
      '🧑 Everyone looks different: no applicant has the same face or name as the CEO, your staff or another applicant.',
    ],
  },
  {
    version: 'alpha 0.28', date: '2026-11-18',
    short: ['🌍 Pick the landscape on its own page', '🏝️ South Seas, 🏜️ Desert, ❄️ Nordic and 🛶 Archipelago', '🌴 Palms, cacti, oases, fjords and skerries', '🏢 Place your head office from Properties'],
    items: [
      '❄️ New landscape: Nordic – dark fir forests with snow, grey rock and snow fields, and 12 long fjords that cut deep into the land.',
      '🛶 New landscape: Archipelago – hundreds of islands and skerries of red granite, water everywhere: the best map for boats and bridges.',
      '🏢 If you have not placed your head office yet, 🏢 HQ → 🏠 Properties has a button to place it.',
      '🌍 The landscape has a page of its own when you start a new game (step 2 of 4), with a little picture and facts about each one.',
      '🌾 In the desert, farms, orchards and forests are only placed on the green land by water, and the land round them is green.',
      '🌴 Forests in the South Seas and the desert have palms – the forest industry itself and the palm forest round it.',
    ],
  },
  {
    version: 'alpha 0.27', date: '2026-11-18',
    short: ['🌍 New landscapes: South Seas and Desert', '🚦 A vehicle limit you raise with managers', '📈 Inflation and 🏦 the bank', '👴 Old vehicles cost more – 🔄 Auto-renew', '📉 Loss list under Finances', '⚖️ Trains earn more, planes less', '🏢 The rival\'s land is shown clearly'],
    items: [
      '🌍 Choose the landscape for a new game: 🌲 Temperate, 🏝️ South Seas (turquoise sea, beaches, palms, many islands, sounds and rivers) or 🏜️ Desert (sand and cacti, green oases with palms, rivers with green banks).',
      '🚦 A vehicle limit: a new company runs up to 50 buses, trams, trucks and trains (ships and planes do not count). Raise it under 👥 Staff: 100 and 150 with a 🗺️ Land Manager, 200, 250 and 300 with a 🚦 Traffic Manager too. Old games get a limit that fits the vehicles they have.',
      '🏢 The rival\'s land is shown in its colour with 🏢 on the 🗺️ land page and can no longer be picked as land to buy.',
      '⚖️ Balance: trains earn 25–75% more for freight (more the further it goes), planes earn less and cost a little more to run, ships earn a little more.',
      '🌊 The harbour panel tells you if the harbour is on the open sea or on a lake, and how many harbours a ship can reach from it.',
      '👴 A tip when 5 or more vehicles are old: turn on 🔄 Auto-renew or say no thanks (no more reminders). It can be switched on or off any time under 💰 Finances.',
      '📈 Inflation: every year prices and running costs rise 1.5–3% and fares 1–2%. 💰 Finances shows how much since the start.',
      '🏦 When your cash is below zero you get a warning every month. After 3 months the bank lends you what you need. When it will lend no more you have 12 months to get above zero – then the bank takes over and the game is over.',
      '👴 Old vehicles cost more to run (+4% a year after 12 years, 20 for trains, ships and planes) and break down more often the older they get.',
      '🔄 Auto-renew (💰 Finances): vehicles older than 10–30 years get the newest model of their kind, 3 a month, when there is money to spare.',
      '📉 💰 Finances lists the vehicles that lost money last year – 🔍 change the route or 💲 sell.',
      '💡 A tip when the company has not grown for two years: buy more land, or build trains and ships to reach further.',
      '📜 Contracts are switched off for now.',
      '📦 A warning when goods or passengers pile up at a station that a line serves, with a ➕ Buy another button.',
      '🏭 An industry that makes goods nobody picks up says so – in its panel and once as a message.',
      '🗨️ The question about a new station\'s name waits until the newspaper (or another name question) is closed.',
      '🛡️ The way-finding can no longer hang the game when a stop is not on the map.',
      '📖 The help guide has a new page: Money, the bank and old vehicles.',
    ],
  },
  {
    version: 'alpha 0.26', date: '2026-11-18',
    short: ['🐞 Demolish and building work again', '⚓ Ports menu in 3 steps', '💥 Demolish your harbours and boatyards'],
    items: [
      '⚓ The Ports menu works in 3 steps like Trains and Road: ⚓ Harbours (freight harbour, ferry terminal, boatyard), ✈️ Airports (small, big) and ⛏️ Canals (two-way, one-way).',
      '💥 Demolish works on your own harbours, ferry terminals, airports and boatyards (10% of the build price) – not while a line uses it or a boat is being built there.',
      '🐞 Fixed: in 0.25 tapping or dragging to build or demolish (houses, roads, track…) gave a Script error – a new function had the same name as the one that works out the tiles.',
    ],
  },
  {
    version: 'alpha 0.25', date: '2026-11-18',
    short: ['🚃 Buy, sell and change wagons in the depot', '🚃 8 wagon types that carry several goods', '🛠️ Boatyards build your boats', '⏱️ Boats and planes at real speeds', '📜 Contracts', '📊 What each kind of goods earns', '🧑‍✈️ All your crews under Staff'],
    items: [
      '🧹 Under the hood: extras.js split up – vehinfo.js (Wikipedia texts, fleet history) and lines.js (line overlay, line map, shared stop names). Nothing changes in the game.',
      '🏛️ History shows a picture of each model, as in the depot (trains with as many wagons as they can pull), and the tab counts the models you have had.',
      '🚢 ✈️ Pictures of every boat and plane, seen from the side like the trains and buses – when you buy one and in 🏛️ History.',
      '🏢 A saved game opens with the view at your head office (or a town on your own land), not out in land you have not bought.',
      '💥 Canals can be demolished: the tile is filled in and becomes grass again (half the digging cost). Sea, lakes and rivers stay.',
      '🔀 Mixed freight trains: freight wagons in one train can carry different goods – each loads where its goods are and unloads where they are wanted, and you are paid for each. Choose 🔀 Mixed freight when you buy a train, or change the wagons later. Passengers are never mixed with freight; train sets keep their cars.',
      '🚃 Wagons (a button on each train): in a depot you can add wagons, sell them (half the price back), give a freight wagon other goods (30% of the price) and move wagons forward or back with ‹ ›. Not in a depot? 🔧 Go to the nearest depot – the train waits there until you tap ✅ Done.',
      '🚃 8 wagon types instead of one wagon per goods: ⛏️ open (coal, iron ore, wood chips), 🌾 grain, 🪵 flat (timber, steel), 🛢️ tank (crude oil, fuel), 🥛 milk, 📦 box (goods, paper, newspapers), ❄️ refrigerated (meat, sausages, dairy, food, apples, potatoes) and 🐄 livestock (pigs, chickens). A wagon loads whichever of its goods waits at the station and is wanted further along the route – e.g. paper to the printing works and newspapers back. Trucks get the same bodies. Each type has its own look on the map and in the pictures.',
      '✈️ Nicer plane pictures: short legs, a rounded nose with a cockpit, rows of windows, doors, a cheat line, a white band on the fin, engine pods and an upper deck on the jumbo.',
      '🛠️ Boatyards (⚓ Ports → 🛠️ Boatyard): ships and boats are built at a boatyard by the water. You still choose a new boat at a harbour; it is built at the nearest yard with water all the way, then sails to the harbour and starts its line. You see it on the slipway and on its way.',
      '⏱️ Boats and planes now go at speeds that match trains and cars: a boat about 2 tiles a day (hydrofoil 4, barge 1.5), planes 8–14 and jets 20. A trip takes as long as the way really is – short boat trips are no longer 9 days at least. Pay is still by distance.',
      '📖 The Rail Bus has its own Wikipedia link (Railbus).',
      '🚂 Buying a train shows its facts: type, power (hp and kW), top speed, what it pulls, price, running cost and the years it is built.',
      '🗺️ The line map has tabs for all lines, buses & trams, passenger trains, freight trains, trucks, boats and planes.',
      '🔁 Trucks can get a new body (tipper, tanker, fridge body…) in a truck depot – the 🔁 Body button sends the truck there.',
      '🛠️ Ships need a service at a boatyard every 4 years. Overdue ships sail slower and break down now and then. Tap 🛠️ Service on the ship: at the next harbour it sails to the yard, is looked after for 5 days and sails back.',
      '📊 Goods (HQ → 📊 Goods): what each kind of goods and passengers has earned this year and last year, and what each wagon type earns.',
      '📜 Contracts (HQ → 📜 Contracts): towns and industries ask for an amount of goods within a time. Sign up to 3 at a time; deliver to a station near them and you get a bonus on top of the usual pay.',
      '🧑‍✈️ Staff shows your crews too: bus, tram, truck and train drivers, firemen on steam engines, conductors, ship captains, deckhands, stewards, pilots, cabin crew and the mechanics in the depots – how many, the wage each and in all (part of the running costs).',
      '📖 The help guide has new pages: Boatyards and boats, Wagons and wagon types, and Head office.',
    ],
  },
  {
    version: 'alpha 0.24', date: '2026-11-16',
    short: ['🗺️ A metro-style line map under HQ', '👥 Staff at the head office', '🏢 A rival on the big island', '🎫 Land permits', '⚓ Freight harbours and ferry terminals', '🏛️ The history of your fleet', '↻ Turn train depots'],
    items: [
      '✈️ Fixed: planes now land on the runway and taxi to their stand, instead of landing on the parking stands',
      '📖 A little history for every vehicle when you buy it – a line about the real kind of vehicle of that time – and a link to read about that kind on the English Wikipedia (opens in your browser)',
      '‹ › Pick the engine, bus, truck cab or tram with big arrows (with "3 of 8"), and what it carries from a drop-down list',
      '🗂️ The Assistant is the first one you hire: it finds the applicants for every other job (more applicants, and one with experience, as it gets better) and does not take a place. 💬 Customer Service Manager: your stops and stations rate 10–30% better, so you get more of the cargo where you and the rival pick up at the same industry',
      '👥 Staff (🏢 → Staff): hire managers at the head office – 🔧 Workshop (cheaper, quicker repairs, fewer breakdowns), 🚦 Traffic (shorter stops, quicker way round at red), 📊 Finance (lower loan interest, a New Year report on losing lines), 🏗️ Building (cheaper track, roads, canals and bridges), 🗺️ Land (cheaper land, an extra permit every 8 years), 🤝 Sales (better pay for freight). Each has a face, a name and a wage, gets better after 5 and 10 years or on a course, and can be let go. The head office gives 1–4 places (steps 4, 7 and 10 give more)',
      '🐢 A calmer pace: at 1× time runs at 60% of before, so trains, buses, trucks, ships and planes move slower (3× and 8× too). A year now takes about 10 minutes at 1×',
      '🔍 You can zoom out much further than before',
      '📍 Find it on the map: a button on each property under 🏢 → Properties takes you to the building',
      '🏢 A rival on the big island: when you buy your 3rd piece of land you are asked if you want one. It gets 4 pieces of land of its own a little way from yours (tinted in its colour) and builds truck routes between the industries there. Neither of you can build on the other\'s land; buy the rival out and its land is yours',
      '🧭 The compass sits at the far right of the button row',
      '🎫 Land permits: money alone does not buy land. Each piece needs a permit as well. You start with 1, get one every 4 years, one when every industry on your land is served (again after each new piece) and one each time a town of yours passes 2,000 people – keep at most 3. The 🗺️ page shows how many you have and when the next comes',
      '🧭 One turn button only (it turns the world one way); the compass sits in the row of buttons where the other turn button was',
      '⚓ Two kinds of harbour (Ports): a ⚓ Freight Harbour for freight boats and a 🛳️ Ferry Terminal for people – a light hall with a glass roof, a covered walkway and cars waiting. People from the houses round a terminal come to sail. Each harbour offers only the boats that fit it (the car ferry works at both)',
      '🧵 The line map draws each line along its real track or road, not straight over the houses',
      '🏛️ Vehicles → new History tab: every train, bus, truck, tram, ship and plane model you have had – how many, how many still running, which years, total and average earnings, the model\'s build years and a Wikipedia link. Sold and replaced vehicles are remembered (G.fleetHist).',
      '🚦 Signals show their lights only towards the trains they are for – one turned away from you shows just the back of the box until you turn the map.',
      '🔧 A train depot built with its opening against a straight track lays a curve each way into that track by itself, so trains can leave the depot in both directions.',
      '↻ Train depots can be turned (button in the depot): it opens onto the track on its new sides, and the curves it laid before are taken up.',
      '🏘️ Tapping a town\'s name sign opens the town info; renaming is done with ✏️ Rename there.',
      '🔗 A new station or stop within 4 tiles of another one asks if it should get the same name (the nearby name is filled in; tap your own name to keep it). On the line map stops with the same name are one station.',
      '🗺️ HQ → Line map: a metro-style map of your trains, buses and trams – lines only straight or at 45°, a colour and a name for each line (✏️ rename, 🎨 colour), big rings where lines meet, sea and rivers in light blue, tabs All / Trains / Buses / Trams, tap a line to pick it out and a station to go there, 🔍 bigger.',
    ],
  },
  {
    version: 'alpha 0.23', date: '2026-11-16',
    short: ["🚢 9 new boats – ferries, cruise ships, barges and more", "⛏️ Canals, two-way or one-way", "🌊 Ships you see sailing", "🧵 A map of all your lines in colour", "✈️ Planes take off and land"],
    items: [
      "✈️ Planes taxi out to the runway, roll faster and faster and take off – and at the other airport they come in low, land, slow down and taxi to their stand (with a shadow on the ground)",
      "🚚 Fixed: trucks and buses could get stuck for good at a junction, each waiting for the next one in a ring. Now the one that has waited longest squeezes through",
      "Fixed: in the vehicle list a row with three lines of text did not fit",
      "🚢 More boats. Freight: Canal Barge (1930), Tug & Barges (1950), Bulk Carrier (1960). People: Passenger Ferry (1930–1975), Sightseeing Boat (1950), Car Ferry (1960, people and freight), Cruise Ship (1960, pays extra), Hydrofoil (1975, fast), Electric Ferry (2015, cheap to run). Harbours take passengers now – people from the houses round them come to sail",
      "⛏️ Canals (Ports → Canal): dig a waterway from the sea inland, build a harbour beside it; roads and track cross it on a bridge",
      "🌊 On the big island the ships really sail: you see them go along the water from harbour to harbour, round the coast and through canals. A trip is paid and timed by how far the ship sails, and a line needs water all the way",
      "Fixed: a train inside a tunnel could get stuck with \"No route found!\" (for example after loading a game) – it now finds its way from the tunnel mouth in front of it",
      "↔️ Two-way canals (small boats only – they can meet) and ➡️ one-way canals (every boat, all the same way, arrows on the water). Tap a canal with the canal tool to change it. Ships find their way by these rules; a line needs a way there and back",
      "🧵 The line map: a button beside 👻 shows every line in its own colour (trains, buses, trams, trucks, maglev, ships along the water, flights as arcs), stops as dots, and a gold ring round each industry something serves (grey when nothing does). A list of all lines – tap one to find it",
    ],
  },
  {
    version: 'alpha 0.22', date: '2026-11-14',
    short: ["🛠️ Fixed: the map was blurry and zoomed in", "🛠️ Fixed: an empty yellow box at the top"],
    items: [
      "Fixed: in 0.21 the map was drawn far too big and blurry",
      "Fixed: an empty yellow guide box showed at the top of the screen",
    ],
  },
  {
    version: 'alpha 0.21', date: '2026-11-14',
    short: ["🌉 Bridges over land, roads and track", "🗺️ An overview map of the island", "➕ Buy another vehicle on the same route", "🚌 Sharper, rounder vehicles", "🧭 A guide for your first bus line"],
    items: [
      "🌉 Bridges over land, roads and track too (not over houses, industries or stations): a road bridge over a railway, a rail bridge over a road. What runs under the bridge stays and works – no level crossing under it",
      "🗺️ An overview map of the whole island at the top of the 🗺️ page – tap it to go there",
      "➕ Buy another: on a vehicle's page, buys one more just like it on the same route (at the nearest depot of its kind)",
      "⚠️ A warning when a vehicle has not moved for a month, with what is wrong",
      "🧭 A short guide for a new company: the first bus line step by step (✕ closes it)",
      "🚌 Nicer vehicles: drawn at the phone's full sharpness, with bevelled corners, a thin outline, a light roof edge and wheels with hubs – and a little bigger (trains, buses, trucks, trams and the maglev)",
    ],
  },
  {
    version: 'alpha 0.20', date: '2026-11-14',
    short: ["🏝️ One big island – buy land piece by piece", "🔄 Old games become one island, with all you built", "👻 See-through houses and trees", "🏭 Signs over the industries"],
    items: [
      "👻 See-through button (beside the turn buttons): houses and trees turn almost invisible, so it is easy to build track and stations in towns and to find industries in a forest. Tap again to show them",
      "🏭 Signs over the industries, like the town names, with an icon and the name – easy to find, also in a forest",
      "🏝️ (Alpha 0.20) One big island instead of separate maps: 384 x 384 tiles in 6 x 6 pieces of land. You own the 4 in the middle (10 towns); buy pieces next to your land on the 🗺️ page (first €50,000, each next one 25% dearer). The 8 regions round the middle have 5 towns each. Land you do not own lies grey and still (no town growth, no cars), so the phone only works on your land. Old games are joined into one island when loaded: every map you had goes to its place with all you built (vehicles, stations, track, signals, maglev, bridges, tunnels) and its land is yours; maps you never opened are made new with 5 towns each. Ship and plane lines now run between harbours on the one map, paid by distance",
    ],
  },
  {
    version: 'alpha 0.14', date: '2026-11-11',
    short: ["🚦 Better train signals: keep right, one-way lights, no more trains stuck head on", "🚝 Maglev lines with more stations and 🔁 passing places", "📋 All vehicles in one list, with maglev and trams", "📈 A 20-year chart and 🏅 badges on the company page", "🛠️ Fixed: a freeze with trains, and electric trains bought with no wires"],
    items: [
      "🚦 Better train signals: trains keep right on double track (each way has its own track, so they do not meet head on); in X-overs, switches and stations a train only takes the tiles it drives over, so two trains pass through an X-over or a station at the same time on their own tracks; a train does not drive out onto track that a train coming the other way is already on its way into (the one that has waited longest goes first); a train heading for a taken platform picks a free one; a way round a train never goes along the wrong track",
      "🚦 One-way signals: a new signal shows one light, to the trains it stops – on double track the way trains run on that track, on single track towards the nearest switch (put one in front of a switch and one after it the other way). Tap a signal to turn it, again for both ways, again to take it down. Old signals stay both ways until you tap them",
      "🚦 A tip shows when trains have waited at a red signal for a long time (they may be waiting for each other): an X-over in front of each station on double track, a passing loop on single track",
      "Fixed: the game could freeze when a train kept changing its way at a signal",
      "🚝 Maglev lines with more stations: tap the stations in the order the train should stop (2 or more); it runs them in turn and starts again",
      "🚝 One maglev train per line – the trains cannot pass each other on the single guideway. Build a 🔁 passing place (Trains → 🧲 Maglev → Passing: 3 tiles with two tracks) and a second train can run: one waits on the side track while the other goes by. At most 2 trains on one maglev line",
      "📋 Your vehicles: a tab with all vehicles, and tabs for 🚝 maglev trains and 🚋 trams (the tabs sit in two rows)",
      "Fixed: buying an electric train where there are no ⚡ wires took the money and the train stood hidden in the depot. Now it is not bought (no money taken) and you are told to build wires",
      "🏅 Badges have moved to 🏢 Your company: a big Badges button with the latest medals opens a page of their own (no longer under Finances → History)",
      "📈 A chart on the 🏢 Your company page, under the buttons: 20 years of the company, with buttons for 🚗 vehicles (all kinds, on all maps) and 💰 income per year. The last bar is this year so far. More charts later",
    ],
  },
  {
    version: 'alpha 0.13', date: '2026-11-11',
    short: ["🚋 Trams – on tram track in the street or on grass", "📰 A newspaper every New Year", "🏙️ Market square, department store and 7 more town buildings", "🆕 New game in 3 pages with 28 company logos", "🧪 Test games from the ! button"],
    items: [
      "🛍️ New town buildings: the Shops are now a market square (stalls with striped roofs, a kiosk and a shop – from 600 people), and big towns get a 🏬 department store too (three floors, big windows, a striped awning – from 2,000 people)",
      "🅿️ The head office and the offices hang together with the road: the parking is turned towards the road, and a driveway (gravel or tarmac, like the parking) runs out to every road next to the building",
      "📄 The 🏢 company button and the 🗺️ island button open full pages, like Finances: the company page (vehicles, staff, CEO, properties) and the island map; ‹ and the phone's back button go back one page at a time",
      "The welcome text says the year the game started (1930 or 1950)",
      "🆕 New game in three pages: 1) the year and your person, 2) your portrait in a gilt frame with your name on a brass plate, 3) pick one of 28 company logos (many with the first letter or the two initials of the company name, in different shapes, colours and type) and name the company. The logo shows on the 🏢 HQ page and can be changed on the CEO page",
      "🏙️ Seven more town buildings as towns grow: 📮 post office (400 people), 📚 library (1,000), 🚓 police station (1,200), 🏦 bank (1,300), ⚽ sports ground (1,600), 🏇 statue garden (1,800 – hedges, flower beds and a gilt rider on a horse on a tall pedestal) and 🏨 hotel (2,200)",
      "🚋 Trams (Road → 🚋 Trams): lay tram track like road. In a street the rails go into the road – cars, buses and trucks still drive there, so the tram waits in the queue and in town traffic. On grass it is the tram's own track with gravel and sleepers. A track in each lane, so trams pass each other; the overhead wire and poles come with it. Where the tram track crosses a railway the tram waits for the train. 🚊 Tram stops on the track (like bus stops) and a 🏚️ tram depot where trams are bought and repaired. Six trams: Clipper (1930–1958), Boulevard (1950–1985), Twinset (1965–2000), Lowliner (1990–2022), Glide (2015 →) and Hydro Tram (2022 →, with H2), from 30 to 200 seats. Old trams can be replaced and break down like other vehicles",
      "🧪 Admin page: a ! button on the start page opens test games – start in 1930, 1950, 1970, 1990, 2000 or 2020 with €10,000,000 and no loan, in a slot of its own (the three save slots are not touched). Play on or delete the test game there",
      "📰 The newspaper: every New Year a paper comes out with the news of the year – new trains, buses, trams, truck cabs, ships and planes you can buy now (with pictures), towns that open new buildings or pass 500, 1,000, 2,000… people, industries that grow or shrink, your result (and record years), the rival, the star vehicle of the year and old vehicles. The paper changes with the times: The Island Courier (1930–1959), ISLAND DAILY (1960–1994) and island·news (1995 on). Read old editions under ☰ → 📰 Newspaper; it can be turned off",
    ],
  },
  {
    version: 'alpha 0.12', date: '2026-11-11',
    short: ['🚂 The app icon fills the whole circle on the phone'],
    items: ['The app icon on the phone no longer sits in a white ring: the sky, the grass and the track fill the whole round icon, with the steam engine in the middle'],
  },
  {
    version: 'alpha 0.11', date: '2026-11-11',
    short: ['📱 The new game page scrolls on the phone', '🔄 Replace suggests an engine of the same kind'],
    items: [
      'Fixed: the new game page (year, person, names) could not be scrolled on a phone',
      '🔄 Replace suggests the newest model of the same kind – a steam or diesel train is no longer offered an electric engine first, and buses and trucks get the usual newest model',
    ],
  },
  {
    version: 'alpha 0.10', date: '2026-11-11',
    short: ['🕰️ Start in 1930 or 1950', '👔 Pick your CEO and place your 🏢 head office', '🚚 A truck for every cargo, cabs and buses by era', '🧲 Maglev and 🌉 bridges', '🔄 Replace old vehicles'],
    items: [
      '🕰️ New game: start in 1930 (steam engines, prewar trucks and coaches) or in 1950',
      '👔 Pick one of 40 people as your CEO, give them a name, and place your head office next to a road – houses in the way move',
      '🏢 The HQ button next to the money: vehicles, staff (later), the CEO and 🏠 properties. The head office has 11 steps (one more for every 2 pieces of land you buy), offices 5',
      '💰 Finances show the whole company and each map on its own',
      '🚚 A truck of its own for every cargo, truck cabs by era, and 🚌 buses by era (also hydrogen buses)',
      '🚆 New trains: Valley Twin, Valley Trio, Hydra, Aqua Liner; Silver Comet and Aqua Liner take 3 to 9 cars',
      '🚢✈️ Ships and planes by era',
      '🧲 Maglev on its own guideway from 2010, and 🌉 bridges for roads and track',
      '🔄 Replace a vehicle when its model is no longer made – old ones break down now and then with smoke from the cab',
    ],
  },
  {
    version: 'alpha 0.09', date: '2026-11-09',
    short: [
      '💰 Finances and 📋 Vehicles are pages of their own',
      '🏅 Badges: 29 medals to win',
      '🚃 Up to 8 wagons, and a picture of your train',
      '🚦 Trains pass each other at passing loops',
      '🛟 Fixed the black map after loading a save',
    ],
    items: [
      '💰 Finances is a page of its own (tap the money): cash and loan (borrow, repay, repay all), this year and last year, and where the money comes from',
      '📅 Finances → History: a chart of every year – tap a year for income and costs, profit by kind of vehicle, the best and worst vehicle, what was delivered and how the company stood',
      '🏅 Badges (🏢 Your company → 🏅 Badges): 29 pixel medals in bronze, silver and gold – first vehicles, good years, millionaire, big fleets, the whole island, a takeover and more',
      '📋 Vehicles sits next to the money: one tab each for trains, buses, trucks, ships and planes, with profit this year and in total, and when each one needs a 🔧 repair',
      'The money at the top is shown short over a million: €1.02M',
      '🚃 Longer trains: 8 wagons (7 behind a steam engine with a tender) – as many as fit at a platform',
      '🖼️ See your train from the side in the depot and in its panel – it changes as you add or take away wagons',
      '🔧 Repair a train and add or take away wagons at the same time',
      '🔧 Train depots work both ways, and track dragged from a depot into the side of a straight track gets switches both ways',
      '🚦 Trains meeting at a passing loop take the free track, never wait on the switches, and do not drive out onto single track towards a train coming the other way',
      '🛤️ A side track leaving a switch is drawn as round bends (no more track sticking out)',
      'Fixed: after loading a save, town cars could stop the game – this was what turned the map black',
    ],
  },
  {
    version: 'alpha 0.08', date: '2026-11-09',
    short: [
      '🚛 Road Trains: a truck with a trailer that carries 45',
      '🛟 An error can no longer stop the game – fixes the black map',
      '⚠️ Error log under ? to send to the developer',
      '🚧 The railway fence follows curves and diagonals',
      '🚚 Buses and trucks keep their distance and queue',
    ],
    items: [
      '🚛 Road Trains at the truck depot: a truck with a box and a trailer that follows it round corners. Carries 45 instead of 20 (€42,000, €5,200/yr, a little slower)',
      '🛟 An error can no longer stop the game: if one vehicle, tile or picture runs into a problem the game goes on (fixes a black map that stayed after a restart)',
      '⚠️ Error log under ? (next to About us): errors the game runs into are kept there with time and game date, with 📋 Copy the log and 🗑️ Clear',
      '🚧 The railway fence follows curves and diagonal track, and the fences meet without gaps at every corner',
      '🚚 Buses and trucks keep their distance: one that comes up behind another waits in a queue, and two bought together leave the depot one after the other',
      'Fixed: two road vehicles meeting at a dead end could wait for each other for ever',
    ],
  },
  {
    version: 'alpha 0.07', date: '2026-11-09',
    short: [
      '🗺️ Maps are 4 times bigger: 10 towns and 20 industries on each',
      '🏢 A rival company from the third map – if you want one',
      '🐄 Farms: milk, dairy, potatoes, chickens, meat and sausages',
      '✈️ Small and big airports – jets fly between big ones',
      '🚦 Signals you place yourself, 🛤️ track pieces and 3-step build menus',
    ],
    items: [
      '🗺️ Maps are 4 times bigger: 128 x 128 tiles with 10 towns and 20 industries each. Your old maps grow round what you built',
      '🏢 A rival company: before the third map of the island opens you choose a rival (Easy, Normal or Hard) or none – the choice holds for every map after it. The rival builds truck routes with its own money and colour, the better service gets more of a shared cargo, and only your own routes count for opening maps. ☰ → 🏢 Companies compares you, and a rival doing badly can be bought out',
      '🐄 Cow Farm → milk → 🧀 Dairy → dairy products; 🥔 Potato Farm → potatoes → Food Factory; 🐔 Chicken Farm → chickens → 🔪 Slaughterhouse (takes pigs too) → meat → 🌭 Sausage Factory → sausages. Towns take milk, dairy products, potatoes, meat and sausages',
      '✈️ Two airport sizes: 🛩️ Small airport (3 x 3) and ✈️ Big airport (4 x 4). A big airport draws more travellers and takes 🛫 Jet Airliners with 120 seats between big airports',
      '🚦 Signals are yours to place – no more automatic red lights. Trains → 🔀 Junctions → 🚦 Signal',
      '🛤️ Track pieces: two straights and four corners as they look on screen, besides ✨ Auto',
      'Build buttons in 3 steps: main button → group → item',
      'Double-tap the map to zoom in one step',
      '🗺️ The island button sits next to the money',
      '🏝️ The Heartland is free; the other 8 maps are one purchase in the Android app',
      '🚧 A low blue fence along straight railway track',
    ],
  },
  {
    version: 'alpha 0.06', date: '2026-11-08',
    short: [
      '🗺️ The island: 9 maps – open a new one when every industry is connected',
      '🏭 9 new industries: iron, steel, oil, fuel, paper, print, apples and pigs',
      '⚓ Harbours and ✈️ airports with ships and planes between the maps',
      '🚚 Trucks get goods yards and their own depot; 🚗 cars drive in towns',
      '🟥 Bus lanes, 🔧 repairs for old vehicles and one speed button',
    ],
    items: [
      '🗺️ The island: 9 maps – the Heartland in the middle and 8 coast maps round it. When every industry on a map is connected you may open a new map next to it. ☰ → 🗺️ Island takes you between the maps. Money and the date are shared; maps you are not on keep earning about what they earned',
      '🏭 New chains: Iron Ore Mine → Steel Mill → steel to big towns; Oil Well → Oil Refinery → fuel to Fuel Depots; the Sawmill also makes wood chips → Paper Mill → paper → Printing Works → newspapers to towns; Apple Orchard and Pig Farm feed the Food Factory, which now makes food for towns',
      'Every map has its own mix of industries – the Heartland has every chain complete',
      '⚓ Ports menu: Harbours and Airports. Start ship lines and flights to another map; a station nearby delivers to them and takes on what arrives. They keep running while you are on another map',
      '📦 Goods yards and 🚚 truck depots for trucks (Road menu, was Buses). Bus stops and bus depots are for buses',
      '🔧 Vehicles wear out: trains after 20 years, buses and trucks after 10. Tap one and 🔧 Repair',
      '🚗 Cars drive around every town – the bigger the town, the more cars',
      '🟥 Bus lanes: in busy towns cars slow buses down, but not in a bus lane',
      'One speed button: tap for faster, hold to pause',
      'Passenger stations are paved all over; the big station has a glass entrance where no track runs out',
      'Tunnel entrances are open cuttings that go down into the ground',
      'Streets next to a train station get sidewalks and bike paths',
      'Fix: trains no longer get stuck on a platform with no way on – they pick the right track or shunt round',
    ],
  },
  {
    version: 'alpha 0.05', date: '2026-11-08',
    short: [
      '🚂 10 engines by era – steam, then diesel, then electric',
      '⚡ Overhead wires for electric trains',
      '⛰️ Tunnels for trains and roads',
      '🚌 Bus central: 3 buses load at the same time',
      'Fix: trains no longer lose their wagons after loading a game',
    ],
    items: [
      '🚂 10 engines, chosen in the train depot: steam from 1950 (Pit Pony, Ironside, Blue Arrow), diesel from the mid 1950s (Yard Cub, Ranger, Valley Railcar, Thunderhead) and electric from the mid 1960s (Volta, Meteor, Silver Comet). Each can be bought from its first year to its last. They differ in speed, power, wagons, price and running cost. Valley Railcar and Silver Comet are train sets with seats built in',
      '⚡ Overhead wires (Trains menu): drag along track. Electric trains only run under wires; depots and tunnels have them inside',
      '⛰️ Tunnels for trains and for buses and trucks: tap where it goes down and where it comes up, in a straight line. They run under houses, trees, water, roads and track – but not under industries',
      '🚌 Bus central (Buses menu): 2 tiles beside a road, a waiting hall with a clock and 3 bays – 3 buses load at the same time. It reaches houses 4 tiles away',
      '↩️ Undo after building: the build is taken away and you get all the money back',
      'Routes with up to 8 stops – tap them in order and then ✓ Done',
      'Easier track: green rings at track ends, automatic switches, 🧭 Connect two stations and 2️⃣ Double track',
      'New passenger stations by width, up to a big glass train shed with a red brick station building and tunnel arches',
      'Freight stations show their cargo in heaps beside the station',
      'Towns never build houses in front of a road end',
      'Fix: trains lost their wagons after loading a game and could get stuck with "No route found!"',
      'Fix: bus stop shelters stood in the middle of the road',
    ],
  },
  {
    version: 'alpha 0.04', date: '2026-11-08',
    short: [
      'Trains wait at red until the other train has passed',
      'Towns grow around your stations – houses in 5 steps, up to towers',
      'Every town has a name sign above it – tap it to rename the town',
      'Name your stations and bus stops yourself',
      'Track, road and vehicles at half size, with sidewalks and bike paths in town',
    ],
    items: [
      'Trains never drive through each other: the plain track between two junctions is one section, and only one train may be in it. A train waits at the red signal until the other train has gone past, and takes the free track of a passing loop or double track if there is one',
      'Trains also wait inside the depot until the track outside is empty',
      'Change route: tap a train (the engine or any wagon), bus or truck and choose 🔀 Change route, then tap the two new stations',
      'Wagons fill up from the front, so you can see how full a train is: coal and grain heaps, timber logs, goods vans with doors open when empty',
      'Loaded trains and trucks are slower: freight up to 35 %, passengers 10 %',
      'Forests give timber from the trees around them. Cut the trees down and the wagons stay empty; trees slowly grow back on free grass nearby',
      'Name every new station and bus stop yourself, with suggestions to tap. ✏️ Rename in the station info',
      'Towns are named after towns in France, England, Sweden and Italy. The name stands a little above each town – tap it to see the town, and ✏️ Rename there to give it a new name',
      'Track, road, trains, buses and trucks at half size',
      'Town streets have sidewalks and red bike paths on both sides; country roads are narrow with gravel edges',
      'Houses grow in 5 steps: cottages (4 on a tile), family houses (4), town houses (4), apartments (2) and a tower (a whole tile). The nearer a passenger station, the bigger a house may grow',
      'Every house stands next to a road; towns build their own roads. Towns visited by trains or buses grow much faster, and every town has a top size',
      'Towns get a church, shops, a school, a park, a town hall, a fire station and a hospital as they grow',
      'A passenger station or bus stop out in the country starts a new village around it',
      'The town info shows the people, the top size, the houses at each step and the town buildings',
      'Tap an active build button again to turn it off',
      'Games saved in alpha 0.03 keep their towns: old houses, flats and towers become steps 2, 4 and 5',
    ],
  },
  {
    version: 'alpha 0.03', date: '2026-11-07',
    short: [
      'Switches and X-overs with long diagonals so trains can change track',
      'Red and green signals on both sides – trains go through one at a time',
      'Level crossings with barriers and flashing lights',
      'Wider passenger stations (1–4 tracks) and new freight stations (1–2 tracks)',
      'A compass that always shows north',
    ],
    items: [
      'New railway: tracks only join where you draw them – a track laid next to another runs alongside it',
      'Switch: one track becomes two with a long diagonal over 2 × 2 tiles. Tap it again to turn it',
      'X-over: a long X between two parallel tracks so trains can change track both ways (2 × 2 tiles)',
      'Crossings: draw a track straight over another track',
      'Red and green signals in front of every switch, X-over and crossing, from both directions. The whole switch or X-over is one block: a train waits at red until it is free',
      'Trains bought at a depot wait inside until the way out is free, then leave one at a time',
      'Level crossings: barriers come down and red lights flash when a train is within two tiles; buses and trucks wait at the barrier',
      'Passenger stations are 3 tiles long and 1–4 tracks wide; new freight stations (crates and a gantry crane) are 3 tiles long and 1–2 tracks wide. Passenger trains use passenger stations, freight trains use freight stations',
      'Smaller trains: at most 4 wagons so the whole train fits at the platform; each wagon now holds 40 instead of 30',
      'Compass above the turn buttons: the red needle always points north. Tap it to turn north back up',
      'Fix: a train turning back at a station in a bend always finds its way home',
      'Fix: loading a saved game no longer stops the game',
      'Games saved in alpha 0.02 are converted to the new railway automatically',
    ],
  },
  {
    version: 'alpha 0.02', date: '2026-11-05',
    short: [
      'Turn the world with the new ⟲ ⟳ buttons to build behind tall buildings',
      'Train depots and bus depots – buy your vehicles there',
      'New toolbar: Trains and Buses open their own build buttons',
      'Houses in the way are moved, not torn down – with scaffolding while they are rebuilt',
      'Round rail bends and a brand new green Express train',
    ],
    items: [
      'Turn the world: the ⟲ ⟳ buttons rotate the map 90° so you can see and build behind tall buildings. The view is saved with your game',
      'New toolbar: Info, Trains, Buses, Demolish and Vehicles. Trains opens Rail, Station and Depot; Buses opens Road, Bus stop and Bus depot',
      'Train depot: trains are bought at a depot by your track. Choose cargo and wagons, tap two stations and the train drives out and starts its route',
      'Bus depot: buses and trucks are bought the same way at a bus depot by the road',
      'A warning box shows what will be removed (trees, houses, roads, track, stations) and what it costs before you build or demolish',
      'Houses are never just torn down: you move them to a free spot within 4 tiles and pay for the move (house €2,500, flats €6,000, tower €12,000). "Place for me" picks a good spot',
      'Moved buildings stand in scaffolding – flats and towers with a crane – for 15, 30 or 45 days before people move back in',
      'Round rail bends, and trains, buses and trucks follow a smooth curve through every corner',
      'New trains: the first train is the green Express with gold bands, a coal tender and maroon and cream coaches. Freight trains get coal wagons, timber flats, grain hoppers and goods vans',
      'New start page pictures: a 1950 steam locomotive above the logo and a high-speed train of the future below it',
      "Fix: the toolbar and the start page keep clear of the phone's rounded corners",
      'Fix: the info panel always opens right above the toolbar and no longer shows as a strip at the bottom when closed',
    ],
  },
  {
    version: 'alpha 0.01', date: '2026-11-05',
    short: [
      'The first playable version of Pixel Transport Company',
      'Buses, trucks and steam trains on an isometric map',
      'Four cargo chains and towns that grow when you serve them',
    ],
    items: [
      'First playable version: start a transport company in 1950 with €200,000 and a bank loan',
      'Isometric map with towns, forests, lakes and industries – a new map for every game',
      'Build roads, railways, bus/truck stops and train stations by drawing with your finger',
      'Buses carry passengers, trucks carry cargo and steam trains carry both with up to 8 wagons',
      'Four cargo chains: coal to power stations, timber to sawmills, grain to food factories and goods to towns',
      'Towns grow faster when you serve them; industries raise or cut their production over time',
      'Finances: running costs, a bank loan with 6% interest, and profit per vehicle',
      'Three save slots, autosave every month and when you leave the game',
    ],
  },
];
const PRIVACY = [
  ['Privacy policy', 'Pixel Transport Company is a game you play on your own phone. This page says what happens with your data.'],
  ['What we collect', 'Nothing. The game does not collect, send or sell any personal data. There is no account, no login and no tracking.'],
  ['Your saves', 'Your companies are saved only on your phone, in the game\'s own storage. They are removed if you uninstall the game. With ☰ → 📦 Export game you can save a copy as a file in your Downloads, and bring it back with 📥 Import game.'],
  ['Feedback', 'Only if you tap 📝 Send feedback, your mail app opens with a message that has the game version, your phone model and the last errors filled in. You see it all, and nothing is sent unless you send the mail yourself.'],
  ['Internet', 'The game is fully offline. Once it is downloaded it needs no internet and no mobile data, and it does not talk to any server. Only the links under About us and More games open your web browser or Google Play.'],
  ['Fair play', 'If the game ever offers something to buy, it is handled by Google Play and the game never sees your payment details. You can never pay to get ahead - everyone plays on the same level.'],
  ['Children', 'The game does not ask for any personal information and can be played by everyone.'],
  ['Changes', 'If this policy changes, the new version will be in the game under ? and on the store page.'],
  ['Contact', 'Questions? Use the contact e-mail on the game\'s Google Play page.'],
];
const WEBSITE = 'https://insumaster.github.io/eek/';
const KOFI = 'https://ko-fi.com/insumaster';
// the standard text: word for word as in E:/Claude/AndroidUtveckla/ABOUT_US.md
const ABOUT = [
  ['PIXEL GAMES by EEK', 'Small pixel games for your phone. Fully offline and never pay-to-win.'],
  ['Our idea', 'We are a small independent game maker from Sweden. We make the kind of games we want to play ourselves: easy to start, deep enough to keep you going for a long time, and always fair. Pick one up for five minutes or get lost in it for hours.'],
  ['Our promise', '- No pay-to-win - you can never pay to get better, everyone plays on the same level.\n- Fully offline - once a game is downloaded it needs no internet and no mobile data.\n- No tracking - your saves stay on your phone, unless you choose to turn on cloud save.\n- What you have played stays yours - if something new costs money, what you already played stays free.\n- We keep making our games better, update after update.'],
  ['Tips and news', 'Found a bug or have an idea? Send us a tip on the website - no account needed, we read every tip. There you also find every update and what is coming next.'],
  ['Support us', 'If you enjoy our games and want to help us make more, you can buy us a coffee. It is completely voluntary and you get nothing extra in the games: everyone plays on the same level.'],
  ['Credits and licenses', 'Fonts: Barlow Semi Condensed (Copyright 2017 The Barlow Project Authors) and Pixelify Sans (Copyright 2021 The Pixelify Sans Project Authors), both under the SIL Open Font License 1.1 – the full license text comes with the game in fonts/OFL-Barlow.txt and fonts/OFL.txt.\nPurchases (when the shop opens): Google Play Billing Library by Google.\nAll graphics are drawn by the game itself, in code. Town names are real places; all companies, vehicles and people in the game are made up.'],
];
const GUIDE = [
  { icon: '🚀', title: 'Getting started', steps: [
    'Find two towns close to each other. Tap 🚚 Road → 🚏 Stops → Bus stop and tap a road in each town to build a stop.',
    'If there is no road between them, choose 🛣️ Road and draw one with your finger.',
    'Choose 🏢 Bus depot and tap next to a road. Tap the depot, pick Bus and tap your stops (2 to 8), then ✓ Done – the bus drives out and starts the line.',
    'Speed up time with ⏩ and watch the money come in.'],
    tips: ['Two stops in the same big town also make a good first bus line.'] },
  { icon: '🛣️', title: 'Roads and stops', steps: [
    'Road: drag from one tile to another. The road follows an L-shape and the cost is shown while you drag.',
    'Bus stop: tap a road tile. It collects passengers from the houses around it (the yellow area). 📦 Goods yard: the same for freight – it collects cargo from the industries around it.',
    '🟥 Bus lane: drag along a town street. In towns with 1,500 people or more the cars slow buses and trucks down – but buses in a bus lane drive past the queue at full speed.',
    '🚌 Bus central: tap a tile beside a road. It takes 2 tiles along the road (small houses there move away). 3 buses stand in their own bays and load at the same time, and it reaches houses 4 tiles away.',
    '⛰️ Tunnel (in both the Trains and the Road menu): tap where the track or road should go down, then where it comes up again in a straight line. Each end takes one tile. The tunnel runs one level down, under houses, trees, water, roads and track – but not under factories and other industries. Then lay track or road up to both ends. Demolish one end to remove the whole tunnel.',
    '🚂 Engines: in a train depot you choose the engine. New ones come with the years – steam from 1950, diesel from the mid 1950s, electric from the mid 1960s, and the ⚡ Valley Twin (two railcars, 200 seats) from 1990, and 💧 hydrogen trains from 2020 (Hydra and the Aqua Liner) that need no wires – and old ones stop being built (the ones you have keep running). Strong engines slow down less with a full load.',
    '⚡ Wires (Trains → 🔧 Depots): drag along track to put up overhead wires. Electric trains only run on track with wires, also through the stations. Depots and tunnels have wires inside already.',
    'Demolish: tap or drag to remove roads, track, houses or unused stations.'],
    tips: ['Water and buildings block roads - red tiles in the preview cannot be built.'] },
  { icon: '🚌', title: 'Buses and passengers', steps: [
    'Buses carry 30 passengers. A line can have up to 8 stops – the bus drives them in order and then starts again.',
    'Passengers gather at a stop as soon as a bus serves it. Both stops need houses nearby.',
    '🔗 Connected stations: train stations, bus stops and tram stops with at most one tile between them share one queue and show one number. Each extra part brings 10% more passengers (up to 50%). Lines straight to more towns help too: 5% for each town after the first (up to 30%). Tap a station to see it.',
    '🏛️ A train station grows when other kinds of stations are connected to it: metro, tram, bus stop or Bus Central. With 2 or 3 tracks it first gets a glass roof and then bigger and bigger houses. It also holds more waiting passengers: 500 with 2 kinds, 550 with 3, 600 with 4 and 650 with 5.',
    '🧵 Tap a station to see the lines that stop there, where they go and what they earn this year. Tap a line to see it on the map with its stops and vehicles.',
    'You are paid when the passengers arrive: more for longer routes, less if the trip is slow.'],
    tips: ['Turn on "Wait for full load" so a bus never drives half empty.'] },
  { icon: '🚇', title: 'Metro', steps: [
    'Trains → 🚇 Metro opens the view under the ground. You need a town with 4,000 people, or towns that have grown together with 6,000 in all. Until then the button is grey – tap it to see how far you have come.',
    'Ⓜ️ Station: tap a tile beside a road. If a house stands there, you move it. Put the stations where many people live, or beside a train station or a bus stop – then they share one queue.',
    '🏚️ Depot: a house beside a road, built the same way. Metro trains are bought and repaired there.',
    '🧵 Line: tap the stations in order and then Dig the line. The tunnels run under houses, roads and water, and the nearest depot is joined by itself. Tap the first station again to make a ring.',
    '➕ Add station on a line: tap a new station and it goes in where it adds the least tunnel – between two stations or at an end, on a ring too. The trains keep running.',
    'Tap the depot or the line to buy trains. A line has room for 2 trains for each stretch between two stations.',
    'The 🚇 button beside the compass shows the tunnels and trains under the ground. Tap a station, a depot or a train there to open it.',
    'A metro train needs a repair every 5 years, or it runs slower. Newer models come with the years: 🔄 Replace a train, or turn on Auto-renew in 💰 Finances.'],
    tips: ['Digging costs the most. Start with a short line through the middle of the city and add stations later.'] },
  { icon: '🚚', title: 'Trucks and cargo', steps: [
    'Build a 📦 Goods yard (Road → 🚏 Stops) on a road next to an industry, for example a coal mine, and another next to an industry that wants the cargo, for example a power station.',
    'Build a 🚚 Truck depot next to a road, tap it, pick the cargo, then tap the goods yards and ✓ Done.',
    'The truck depot sells 🚚 Trucks (20 t) and 🚛 Road Trains – a truck with a box and a trailer that carries 45 t, a little slower and dearer to run.',
    'Every cargo has a truck of its own – a tipper for coal, a tanker for milk, a fridge van for meat and so on. Pick the cargo in the depot to see the truck from the side.',
    '🌉 Bridges: Road → 🛣️ Roads → 🌉 Bridge (or Trains → 🔧 Depots → 🌉 Bridge for track). Drag straight across the water from land to land and pick the kind: Steel Truss (from 1950, 6 tiles), Concrete Beam (1960, 10 tiles), Cable-Stayed (1990, 14 tiles) or Suspension (2000, 20 tiles).',
    '🧲 Maglev (from 2010): Trains → 🧲 Maglev. Drag a guideway on pillars – it goes over roads, track and water. Put a 🚝 station (3 tiles) on a straight bit at each end, tap a station and buy an Arrowhead train to the other one. It runs at 430 km/h and carries 300 passengers.',
    '🚌 Buses come by era too: from the 1950 Bulldog and City Bus to the City Bendy, Double Decker, Boxliner, Bendy Bus, Low-Floor, the ⚡ E-Bus and the 💧 Hydro Bus and Hydro Bendy. Pick the bus in the bus depot – more seats, more speed or a lower running cost.',
    'Truck cabs come by era, like train engines: from the 1950 Roundnose to the modern Cruiser, the ⚡ E-Hauler and the 💧 Hydro (hydrogen, for road trains only). Pick the cab in the truck depot – newer cabs are faster and cheaper to run, but cost more.',
    '🔧 Every vehicle wears out: trains after 20 years, buses and trucks after 10. Tap it and 🔧 Repair – it drives to the nearest depot of its kind and comes back like new.',
    '🛍️ Market square and 🏬 department store: a truck can drive straight to them – tap the building itself as a stop, no goods yard needed. The market takes apples, food and grain, the store goods and food. Each takes so much a month at full pay, more is paid half, and a supplied town grows a little faster.',
    'Trucks drive back empty, so short routes with full loads work best.'],
    tips: ['Tap an industry to see what it produces and how much of it you transport.'] },
  { icon: '🏭', title: 'Industries and chains', steps: [
    '⛏️ Coal Mine → coal → ⚡ Power Station.',
    '⛏️ Iron Ore Mine → iron ore → ⚙️ Steel Mill → steel → big towns (a station that reaches 10+ houses).',
    '🛢️ Oil Well → crude oil → 🏭 Oil Refinery → fuel → ⛽ Fuel Depot.',
    '🌲 Forest → timber → 🔨 Sawmill → goods to towns, and wood chips → 📜 Paper Mill → paper → 📰 Printing Works → newspapers → towns.',
    '🌾 Farm (grain), 🍎 Apple Orchard (apples), 🥔 Potato Farm (potatoes) and 🐖 Pig Farm (pigs) → 🍞 Food Factory → food → towns.',
    '🐄 Cow Farm → milk → 🧀 Dairy → dairy products → towns.',
    '🐔 Chicken Farm (chickens) and 🐖 Pig Farm (pigs) → 🔪 Slaughterhouse → meat → 🌭 Sausage Factory → sausages → towns.',
    'Food goes to towns too: apples, potatoes, milk and meat straight from the farm or slaughterhouse.',
    'Not every map has every part of a chain. Carry the cargo to another map with ⚓ ships or ✈️ planes.'],
    tips: ['Tap an industry to see what it makes, what it takes and how much you carry.'] },
  { icon: '🏢', title: 'A rival company', steps: [
    'Your first two maps are yours alone. Before the third map opens you choose: a rival company (Easy, Normal or Hard) or none. The choice holds for every map you open after it.',
    'The rival has its own money and colour. It builds truck routes between industries – a road, goods yards, a depot and trucks – and later passenger railways between its own towns. It pays the same prices as you. When you own half the island a second rival comes, and a new one comes after you buy one out.',
    'Where you both pick up at the same industry, the better service gets more of the cargo: come often, with newer vehicles.',
    'Only your own routes count for opening new maps. You cannot pull down what the rival owns, and it cannot pull down yours.',
    '☰ → 🏢 Companies shows you side by side. A rival doing badly can be bought cheaply – you get its trucks, yards, depots, roads and cash.',
  ] },
  { icon: '⚓', title: 'Harbours, airports, ships and planes', steps: [
    '⚓ Ports → Harbour: tap 2 x 2 free tiles right by the sea or a big lake. 🛩️ Small airport: 3 x 3 free tiles. ✈️ Big airport: 4 x 4 free tiles.',
    '✈️ A big airport draws people from further away and has room for 🛫 jets: 120 seats and twice as fast, but both ends must be big airports.',
    'Build one on two maps of the island. Tap it and buy a ship line or a flight to the other one, and choose what it carries.',
    'A freight harbour works like a freight station: boats load from and deliver to industries and houses within 4 tiles. Bring cargo from further away with trains or trucks to a station near the harbour.',
    'Passengers fly from an airport – people living nearby, and more if buses or trains bring them.',
    'What a ship or a plane brings waits at the harbour or airport. A station nearby with a train or truck for that cargo takes it on to the industry or town.',
    'Ships and planes keep running while you are on another map.',
    'Tap a boat or a plane on the map to see where it is going, how much it carries and what it earns.'],
    tips: ['Ships carry 300 tons but are slow. Planes are fast but small and dear to run.'] },
  { icon: '🛠️', title: 'Boat depots and boats', steps: [
    '⚓ Ports → 🛠️ Boat Depot: tap 2 x 2 free tiles right by the sea, a big lake or a canal. Boats are bought here, almost like trains at a train depot.',
    'Build two ⚓ freight harbours or two 🛳️ ferry terminals. Tap the boat depot, choose freight or passengers, the boat, the cargo and the two harbours – in the list or on the map, where the ones it can reach are green.',
    'The boat is built in 8 days (a small one) or 16 (a big ship), sails to its first harbour and starts. It is paid for every tile it sails, at least 48.',
    'Every 4 years a boat goes to the depot for a service by itself. You can turn that off on the boat and send it yourself. Overdue boats sail slower and break down now and then.',
    'Tap a boat to change its route or cargo, or to let it wait for a full load. The page says what is wrong when it earns nothing.'],
    tips: ['Build the boat depot by the same water as your harbours – a boat cannot sail over land.'] },
  { icon: '🚃', title: 'Wagons and wagon types', steps: [
    'There are 8 wagon types: ⛏️ open (coal, iron ore, wood chips), 🌾 grain, 🪵 flat (timber, steel), 🛢️ tank (crude oil, fuel), 🥛 milk, 📦 box (goods, paper, newspapers), ❄️ refrigerated (meat, sausages, dairy, food, apples, potatoes) and 🐄 livestock (pigs, chickens).',
    'A wagon loads whichever of its goods waits at the station and is wanted further along the route – a box van can take paper to the printing works and newspapers back.',
    'Tap a train and 🚃 Wagons. Wagons are only changed in a depot: 🔧 Go to the nearest depot, and the train waits there until you tap ✅ Done.',
    'In the depot: ➕ add a wagon, ✖ sell one (half the price back), pick another wagon type (30% of the wagon price) and move wagons with ‹ ›.',
    '🔀 Mixed wagons: a freight train can have wagons of different types. Choose it under Cargo when you buy the train, or change the wagons later. Passengers are never mixed with freight.',
    'Trucks have the same types as bodies. Tap a truck and 🔁 Body to send it to a truck depot for a new body.'],
    tips: ['When you buy a train the depot shows its facts – power, top speed and what it can pull.'] },
  { icon: '🏛️', title: 'Head office: line map, goods and staff', steps: [
    '🗺️ Line map: all your lines drawn like a metro map. Pick all, buses & trams, passenger trains, freight trains, trucks, boats or planes. Rename and colour the lines, tap a station to go there.',
    '📊 Goods: what each kind of goods and passengers has earned this year and last year, and each wagon type.',
    '👥 Staff: hire managers, and see all your crews – drivers, firemen, conductors, captains, pilots, cabin crew and mechanics – and what they cost. You can take on staff when you run at least 20 vehicles and your income last year is at least 10 times what the staff would cost. Hire a 🗂️ Assistant first, then ask the assistant to find staff: after 70, 50 or 30 days (by the assistant’s level) a few people come for the jobs you need most, with a tip on who to hire. A better assistant finds more and better people.',
    '🏛️ Vehicles → History: every model you have owned, with its picture.'],
    tips: ['A new stop close to another one asks if it should have the same name – then they show as one station on the line map.'] },
  { icon: '🏦', title: 'Money, the bank and old vehicles', steps: [
    'Prices and running costs rise a little every year (inflation), and fares rise a bit slower – newer, better vehicles keep you ahead.',
    'Vehicles get old: after 12 years (20 for trains, ships and planes) they cost more to run every year and break down more often. 🔄 Replace them, or turn on Auto-renew in 💰 Finances.',
    '💰 Finances shows the vehicles that lost money last year – change their route or sell them.',
    'If your cash goes below zero you get a warning every month. After 3 months the bank lends you what you need. When it will lend no more, you have 12 months to get above zero – or the bank takes over and the game is over.',
    "From the fifth year on you pay tax (25% of last year's profit) and upkeep: for your track and train stations, and harbour and airport fees. The more you run, the more you pay. One twelfth is paid at the end of every month – see 📋 in 💰 Finances."],
    tips: ['Keep some money aside: a few bad months are fine, a year below zero is not.'] },
  { icon: '🗺️', title: 'The island – 9 maps', steps: [
    'Your company starts on the Heartland, the map in the middle of an island of 9 maps. The Heartland is free to play; the other 8 maps come with 🏝️ the full island, one purchase in the app.',
    'When every industry on a map is connected – a train, bus or truck picks up or delivers there – you may open a new map next to one you have. Each opened map that gets fully connected opens one more.',
    'Go between the maps with 🗺️ next to the money. Money and the date are shared.',
    'Only the map you are on runs in full. The others keep earning about what they earned before, while their vehicles and towns wait for you to come back.'],
    tips: ['Tap an industry to see whether it is served.'] },
  { icon: '🚂', title: 'Railways and trains', steps: [
    'Tap 🚂 Trains → 🛤️ Track → ✨ Auto and draw track between two places. Track can cross roads, and bends are drawn round.',
    'Choose 🚉 Station and tap the track at both ends.',
    'Track pieces: Trains → 🛤️ Track shows ✨ Auto, two straights and four corners. Pick a piece, then tap a tile or drag to lay a line of it. Corners dragged on a slant make a straight diagonal track, and a piece laid onto a track joins it.',
    'Green rings show the open ends of your track, stations and depots. Start a drag at a ring (or just beyond it) and the new track goes on from there – with a bend if you turn.',
    'Drag off the side of a straight track, or into the side of one, and a switch is put in there by itself. A track laid next to another without touching it runs alongside it.',
    '2️⃣ Double: drag once and two tracks are laid side by side, with an X-over near both ends. Start at a 2-track station and the tracks go straight on from both platforms. Trains meeting each other take a track each and never have to wait.',
    '🧭 Connect: tap two stations and the game shows a way for new track between them, round water and houses, with the cost. Tap Build track to lay it.',
    '🔀 Switch: tap a straight track to split it into two parallel tracks with a long diagonal. Tap again to turn it.',
    '❌ X-over: tap one of two parallel tracks to join them with an X, so trains can change track both ways.',
    'Draw a track straight over another track to make a crossing.',
    '🚦 Signals (Trains → 🔀 Junctions): tap a straight track to put up a signal, tap it again to take it down. Signals cut the track into blocks: a train waits at red until the block behind the signal is empty. Where there are no signals, trains do not wait for each other – put signals in front of switches, crossings and at both ends of a passing loop.',
    '🚉 Passenger stations and 🏗️ freight stations are 3 tiles long and 1–4 (freight 1–2) tracks wide. A train has room for 8 wagons at the platform (7 behind a steam engine with a tender) – the depot will not let you add more than fit.',
    'Choose 🔧 Depot and tap a tile at your track to build a train depot. Track can go on out of both ends of the depot: a train leaves by the end that leads to its first stop. Drag track from the front of the depot into the side of a straight track and the switch turns both ways, so trains can leave left or right.',
    'Tap the depot, choose the engine, cargo and wagons – a picture shows the train as it will look – then tap the stations (2 to 8) and ✓ Done. The train leaves the depot and starts its route.',
    'When a train goes in for a 🔧 repair you can add or take away wagons at the same time: new wagons cost the same as when you buy them, wagons taken off give half their price back.'],
    tips: ['Trains are only sold at a depot - it has to be connected to the stations by track.', 'Trains cost more but carry far more - they shine on long routes.', 'Stations reach further than stops (4 tiles instead of 3).'] },
  { icon: '🏙️', title: 'Towns', steps: [
    'Towns grow new houses and roads every month, much faster when you serve them.',
    'Towns with many houses also buy goods from factories.',
    'Tap a town to see its market square, its department store and the factories nearby that take goods. Tap one to go there – its page has a button back to the town.'],
    tips: ['Big towns get flats and office towers in the centre - and many more passengers.'] },
  { icon: '🏭', title: 'Industries', steps: [
    '⛏️ Coal Mine → ⚡ Power Station',
    '🌲 Forest (timber) → 🔨 Sawmill → 📦 goods',
    '🌾 Farm (grain) → 🍞 Food Factory → 📦 goods',
    'Sawmills and food factories turn what you deliver into goods that towns buy.'],
    tips: ['Industries that get a lot of their cargo moved often raise their production.'] },
  { icon: '💰', title: 'Money and loans', steps: [
    'Tap your money at the top to open the Finances page: cash and loan, this year and last year, what each vehicle earns, and a chart of every year.',
    'Over a million the money at the top is shown short, like €1.02M.',
    'Finances → History: tap a year to see all about it – money in and out, profit by kind, the best and worst vehicle and what was delivered.',
    '🏅 Badges (🏢 Your company → 🏅 Badges): bronze, silver and gold medals for what your company does – first vehicles, good years, a big fleet, the whole island and more.',
    'Every vehicle has a yearly running cost, and the loan costs 6% interest a year.',
    'Borrow up to €300,000 and pay it back when you are rich.'],
    tips: ['Check 📋 next to the money: your vehicles with one tab each for trains, buses, trucks, ships and planes, sorted by profit, so you can sell the ones that lose money.'] },
  { icon: '👆', title: 'Controls', steps: [
    'Info mode: drag with one finger to move the map, tap things to see info.',
    'Trains and Buses open a row of build buttons above the toolbar. Tap the button again to close it.',
    'Pinch with two fingers to zoom, or tap twice quickly to zoom in one step.',
    'The build buttons come in 3 steps: a main button (🚂 Trains), a group (🛤️ Track) and the thing to build (a track piece). A group remembers what you chose last.',
    'In build modes you draw with one finger and move the map with two.',
    '⏸ ▶ ⏩ ⏭ change the game speed. The back button closes windows and takes you to the start page.'],
    tips: [] },
];
const TIPS = [
  'Start with buses inside or between big towns - they are cheap and earn money from day one.',
  'A train between a coal mine and a power station is one of the best money makers in the game.',
  'Longer routes pay more per passenger or ton, but slow deliveries pay less.',
  'Use "Wait for full load" at mines and farms so trucks and trains never leave half empty.',
  'Keep an eye on the loan: 6% interest a year adds up. Pay it back when you have spare cash.',
  'Serve a town regularly and it grows - more houses means more passengers.',
  'Stations at the edge of a town can reach both houses and a nearby industry.',
];

// ---------- helpers ----------
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const isAndroid = () => !!window.AndroidApp;
function openLink(url) { if (isAndroid()) window.AndroidApp.openUrl(url); else window.open(url, '_blank'); }
function slotMeta(s) { try { return JSON.parse(localStorage.getItem(META_KEY + s) || 'null'); } catch (e) { return null; } }
function show(id) { el(id).classList.remove('hide'); }
function hide(id) { el(id).classList.add('hide'); }
let inGame = false, gameSpeed = 1;

// ---------- pixel art logo (logo-art.js) ----------
// Steam locomotive above the text logo, high-speed train below it: from 1950 to the future.
function drawLogo() {
  const s = innerHeight >= 740 ? 3 : 2;
  artInto(el('logoArt'), steamLocoArt(), s);
  artInto(el('logoArt2'), bulletTrainArt('a'), s);
  el('logoArt2').style.marginTop = (2 - 7 * s) + 'px'; // the art has empty sky above the train
}
window.addEventListener('resize', drawLogo);

// ---------- start page ----------
let confirmDelete = 0;
function renderSlots() {
  const box = el('slots'); box.innerHTML = '';
  for (let s = 1; s <= SLOTS; s++) {
    const m = slotMeta(s), ok = m && m.version === SAVE_VERSION;
    const row = document.createElement('div'); row.className = 'box slot';
    if (!ok) {
      row.innerHTML = `<div class="info"><b class="mut">Slot ${s}</b><span>${m ? 'Old version' : 'Empty'}</span></div><button class="gold" style="min-width:110px">New game</button>`;
      row.querySelector('button').onclick = () => openNewGame(s);
    } else {
      row.innerHTML = `<div class="info"><b class="acc">${esc(m.company)}</b><span>Year ${m.year} - ${fmt(m.money)} - ${m.vehicles} vehicles</span></div>
        <button class="gold" style="min-width:70px">Play</button><button style="min-width:${confirmDelete === s ? 56 : 40}px">${confirmDelete === s ? 'Sure?' : 'X'}</button>`;
      const [play, del] = row.querySelectorAll('button');
      play.onclick = () => playSlot(s);
      del.onclick = () => {
        if (confirmDelete !== s) confirmDelete = s;
        else { localStorage.removeItem(SAVE_KEY + s); localStorage.removeItem(META_KEY + s); confirmDelete = 0; }
        renderSlots();
      };
    }
    box.appendChild(row);
  }
}
function toTitle() {
  if (inGame) { save(true); inGame = false; }
  closePanel(); endPick(); follow = null; speed = 0;
  confirmDelete = 0; renderSlots(); show('title');
}
function enterGame() { hide('title'); hide('newgame'); hide('admin'); inGame = true; speed = gameSpeed || 1; updateTop(); }
function playSlot(s) {
  if (!load(s)) { toast('This save could not be loaded'); return; }
  enterGame();
}

// ---------- new game ----------
let newSlot = 1;
let ngYear = 1950, ngFace = 0, ngLogo = 0, ngPage = 1;
function renderNewGameChoices() {
  el('ngY30').classList.toggle('on', ngYear === 1930); el('ngY50').classList.toggle('on', ngYear === 1950);
  el('ngYearNote').textContent = ngYear === 1930 ? 'Steam engines, prewar trucks and coaches. Everything from 1950 comes on as the years go by.' : 'The vehicles of the 1950s, and everything that comes after.';
  const box = el('ngFaces'); if (typeof PEOPLE === 'undefined') return;
  if (!box.children.length) { box.innerHTML = PEOPLE.map((p, i) => `<img src="${faceUrl(i, 2)}" data-face="${i}" alt="">`).join(''); box.querySelectorAll('img').forEach(im => im.onclick = () => { ngFace = +im.dataset.face; renderNewGameChoices(); }); }
  box.querySelectorAll('img').forEach(im => im.classList.toggle('on', +im.dataset.face === ngFace));
}
// the CEO's portrait in a gilt frame, with the name on a brass plate
function renderPortrait() { el('ngPortrait').src = faceUrl(ngFace, 5); el('ngPlate').textContent = el('ngCeo').value.trim() || 'Your name'; }
function renderLogos() {
  const name = el('ngName').value;
  el('ngLogos').innerHTML = LOGOS.map((L, i) => `<img src="${logoUrl(i, 3, name)}" data-logo="${i}" class="${i === ngLogo ? 'on' : ''}" alt="">`).join('');
  el('ngLogos').querySelectorAll('img').forEach(im => im.onclick = () => { ngLogo = +im.dataset.logo; renderLogos(); });
  el('ngLogoBig').src = logoUrl(ngLogo, 4, name);
}
function showNgPage(n) {
  ngPage = n; ['ngPage1', 'ngPageL', 'ngPage2', 'ngPage3'].forEach((id, k) => { el(id).style.display = k + 1 === n ? '' : 'none'; }); // 1 the start, 2 the landscape, 3 the CEO, 4 the logo
  el('ngStepNo').textContent = n + ' / 4'; el('ngStart').textContent = n < 4 ? 'Next →' : 'Start company';
  if (n === 1) renderNewGameChoices(); if (n === 2 && typeof renderClimPage === 'function') renderClimPage(); if (n === 3) renderPortrait(); if (n === 4) renderLogos();
  el('newgame').scrollTop = 0;
}
function openNewGame(s) {
  newSlot = s; el('ngName').value = 'Pixel Transport Co.'; el('ngCeo').value = ''; ngYear = 1950; ngFace = Math.floor(Math.random() * 40); ngLogo = 0;
  hide('title'); show('newgame'); showNgPage(1);
}
el('ngY30').onclick = () => { ngYear = 1930; renderNewGameChoices(); };
el('ngY50').onclick = () => { ngYear = 1950; renderNewGameChoices(); };
el('ngCeo').oninput = renderPortrait;
el('ngName').oninput = () => { for (const k in logoCache) delete logoCache[k]; renderLogos(); };
el('ngBack').onclick = () => { if (ngPage > 1) return showNgPage(ngPage - 1); hide('newgame'); show('title'); };
el('ngStart').onclick = () => {
  if (ngPage < 4) { el('ngCeo').blur(); return showNgPage(ngPage + 1); }
  const name = el('ngName').value.trim() || 'Pixel Transport Co.';
  el('ngName').blur();
  SLOT = newSlot; newGame(name);
  G.startYear = ngYear; G.ceo = { name: el('ngCeo').value.trim() || 'The boss', face: ngFace }; G.logo = ngLogo; G.hqUp = 0; G.hqMap = null;
  updateTop(); save(true);
  gameSpeed = 1; enterGame(); showHelp();
  if (typeof startPlace === 'function') setTimeout(() => startPlace('hq'), 400);
};

// ---------- help (?) ----------
const ABOUT_TAB = 4;
let helpTab = 0, helpOpen = -1, helpFrom = 'title';
function openHelp(tab = 0) {
  helpFrom = inGame && el('title').classList.contains('hide') ? 'game' : 'title';
  if (helpFrom === 'game') { gameSpeed = speed || gameSpeed; speed = 0; closePanel(); }
  helpTab = tab; helpOpen = -1; renderHelp(); show('help');
}
function closeHelp() {
  hide('help');
  if (helpFrom === 'game') { speed = gameSpeed || 1; updateTop(); } else show('title');
}
el('hBack').onclick = closeHelp;
el('hAbout').onclick = () => { helpTab = ABOUT_TAB; renderHelp(); };
const ERR_TAB = 9;
// 🎮 More games: our other released games and apps (more-data.js). Nothing is fetched from the internet.
const MORE_TAB = 8, MORE_N = MORE.games.length + MORE.apps.length;
const storeKey = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'android', STORE_BTN = { android: 'Get it on Google Play', ios: 'Get it on the App Store' };
const moreCard = g => `<div class="box" style="padding:0;overflow:hidden;flex-shrink:0"><img src="${g.banner}" alt="" style="display:block;width:100%;aspect-ratio:1024/500">
  <div style="padding:8px 10px 10px"><h4 class="big" style="margin:0">${esc(g.name)}</h4><p>${esc(g.text)}</p>
  <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><img src="${g.icon}" alt="" width="44" height="44" style="flex-shrink:0">${g.platforms.map(p => `<span style="border:2px solid var(--border);background:var(--bg);padding:2px 8px;font-size:13px">${esc(p)}</span>`).join('')}${g.stores[storeKey] ? `<button class="gold" data-link="${esc(g.stores[storeKey])}" style="min-height:44px;flex:1;min-width:0;padding:4px 6px;font-size:15px;line-height:1.1">${STORE_BTN[storeKey]}</button>` : ''}</div></div></div>`;
function moreHtml() {
  const part = (n, a) => a.length ? `<b class="mut" style="font-size:14px">${n}</b>` + a.map(moreCard).join('') : '';
  return `<h4 class="acc" style="margin:2px 0;font-size:18px">More from PIXEL GAMES by EEK</h4>
    <div class="mut" style="font-size:14px">Small pixel games for your phone. Fully offline and never pay-to-win.</div>
    ${part('GAMES', MORE.games)}${part('APPS', MORE.apps)}
    ${MORE.developer[storeKey] ? `<button data-link="${esc(MORE.developer[storeKey])}" style="min-height:44px">${storeKey === 'ios' ? 'All our games on the App Store' : 'All our games on Google Play'}</button>` : ''}
    <button data-link="${WEBSITE}" style="min-height:44px">Visit our website</button>`;
}
if (!MORE_N) el('hMore').style.display = 'none';
el('hMore').onclick = () => { helpTab = MORE_TAB; renderHelp(); };
el('hErr').onclick = () => { helpTab = ERR_TAB; renderHelp(); };
[...el('hTabs').children].forEach((b, i) => b.onclick = () => { helpTab = i; renderHelp(); });
const panelBox = (title, text, big) => `<div class="box"><h4${big ? ' class="big"' : ''}>${esc(title)}</h4><p>${esc(text)}</p></div>`;
function renderHelp() {
  [...el('hTabs').children].forEach((b, i) => b.classList.toggle('on', i === helpTab));
  el('hAbout').classList.toggle('on', helpTab === ABOUT_TAB); el('hMore').classList.toggle('on', helpTab === MORE_TAB);
  { const n = typeof errorLog === 'function' ? errorLog().length : 0; el('hErr').classList.toggle('on', helpTab === ERR_TAB); el('hErr').textContent = '⚠️ Error log' + (n ? ` (${n})` : ''); }
  const L = el('hList'); let h = '';
  if (helpTab === 0) {
    h += '<div class="mut" style="font-size:14px">Tap a part of the game to see how it works.</div>';
    GUIDE.forEach((s, i) => {
      h += `<button class="sec${helpOpen === i ? ' on' : ''}" data-sec="${i}"><span class="ic">${s.icon}</span><span class="t">${esc(s.title)}</span><span class="ar">${helpOpen === i ? '-' : '+'}</span></button>`;
      if (helpOpen === i) {
        h += '<div class="box">' + s.steps.map((t, n) => `<div class="step"><b>${n + 1}</b><span>${esc(t)}</span></div>`).join('') +
          s.tips.map(t => `<div class="tip">Tip: ${esc(t)}</div>`).join('') + '</div>';
      }
    });
  } else if (helpTab === 1) {
    h += '<h4 class="acc" style="margin:2px 0;font-size:18px">Tips &amp; tricks</h4>';
    h += TIPS.map((t, i) => `<div class="box step"><b>${['🚌', '🚂', '📏', '⏳', '💰', '🏙️', '🚉'][i % 7]}</b><span>${esc(t)}</span></div>`).join('');
  } else if (helpTab === 2) {
    h += `<div class="mut" style="font-size:14px">You are playing ${esc(VERSION)}</div>`;
    for (const u of UPDATES) {
      h += `<div class="box"><div class="uphead"><b>${esc(u.version)}</b><span class="mut" style="font-size:14px">${esc(u.date)}</span></div>` +
        u.items.map(t => `<p class="notr" style="margin:3px 0;font-size:14px;line-height:1.35">- ${esc(t)}</p>`).join('') + '</div>';
    }
  } else if (helpTab === 3) {
    PRIVACY.forEach((p, i) => { h += panelBox(p[0], p[1], i === 0); });
    h += '<div class="mut" style="font-size:12px">Last updated: November 2026</div>';
  } else if (helpTab === MORE_TAB) {
    h += moreHtml();
  } else if (helpTab === ERR_TAB) {
    // the error log: kept while the game is being made, so problems on the phone can be found and fixed
    const L = errorLog();
    h += `<h4 class="acc" style="margin:2px 0;font-size:18px">⚠️ Error log</h4>
      <div class="mut" style="font-size:14px">Problems the game ran into on this phone, newest first. The game keeps going when one happens. Send a screenshot or copy the log to PIXEL GAMES by EEK.</div>`;
    if (!L.length) h += '<div class="box"><p>✅ No errors so far.</p></div>';
    for (const r of L) h += `<div class="box"><div class="uphead"><b style="font-size:13px">${esc(r.v)}${r.n > 1 ? ' · ' + r.n + ' times' : ''}</b><span class="mut" style="font-size:12px">${esc(new Date(r.t).toLocaleString('sv-SE').slice(0, 16))}${r.day ? ' · game ' + esc(r.day) : ''}</span></div>
      <p style="margin:4px 0;font-size:14px;line-height:1.35;word-break:break-word">${esc(r.msg)}</p>${r.stack ? `<pre style="margin:0;font-size:11px;white-space:pre-wrap;word-break:break-all;opacity:.75">${esc(r.stack)}</pre>` : ''}</div>`;
    if (L.length) h += `<div style="display:flex;gap:8px"><button class="gold" data-err="copy" style="min-height:44px;flex:1">📋 Copy the log</button><button data-err="clear" style="min-height:44px;flex:1">🗑️ Clear</button></div>`;
  } else {
    const abBox = (a, i) => { h += a[1].startsWith('- ') ? `<div class="box"><h4>${esc(a[0])}</h4>${a[1].split('\n').map(r => `<p style="margin:4px 0">${esc(r)}</p>`).join('')}</div>` : panelBox(a[0], a[1], i === 0); }; // each promise is a text of its own, for the translation
    ABOUT.slice(0, -1).forEach(abBox);
    h += `<button class="gold" data-link="${WEBSITE}" style="min-height:48px">Visit our website</button>
      <div class="center mut" style="font-size:12px">${WEBSITE.replace('https://', '')}</div>
      <button data-link="${KOFI}" style="min-height:44px">Support us on Ko-fi</button>
      <div class="center mut" style="font-size:12px;margin-top:4px">${esc(GAME_NAME)} ${esc(VERSION)} (build ${esc(BUILD)})<br>© 2026 ${esc(STUDIO)}</div>`;
    abBox(ABOUT[ABOUT.length - 1]); // the credits come last
  }
  L.innerHTML = h; L.scrollTop = 0;
  L.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const i = +b.dataset.sec; helpOpen = helpOpen === i ? -1 : i; const y = L.scrollTop; renderHelp(); L.scrollTop = y; });
  L.querySelectorAll('[data-link]').forEach(b => b.onclick = () => openLink(b.dataset.link));
  L.querySelectorAll('[data-err]').forEach(b => b.onclick = () => {
    if (b.dataset.err === 'clear') { try { localStorage.removeItem(ERR_KEY); } catch (x) { } renderHelp(); return; }
    const text = `${GAME_NAME} ${VERSION} (build ${BUILD})\n` + errorLog().map(r => `[${r.t}] ${r.v}${r.n > 1 ? ' x' + r.n : ''}${r.day ? ' game ' + r.day : ''}\n${r.msg}\n${r.stack || ''}`).join('\n\n');
    const done = () => { b.textContent = '✅ Copied'; setTimeout(() => { b.textContent = '📋 Copy the log'; }, 2000); };
    const old = () => { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (x) { } t.remove(); };
    try { navigator.clipboard.writeText(text).then(done, old); } catch (x) { old(); }
  });
}
el('tHelp').onclick = () => openHelp(0);

// ---------- what's new (first start after an update) ----------
const SEEN_KEY = 'ptc_seen_version';
function whatsNewDue() {
  const last = localStorage.getItem(SEEN_KEY) || '';
  if (last === VERSION) return null;
  let anySave = false; for (let s = 1; s <= SLOTS; s++) anySave = anySave || !!slotMeta(s);
  const u = UPDATES[0];
  if ((last === '' && !anySave) || !u || u.version !== VERSION || !u.short.length) { localStorage.setItem(SEEN_KEY, VERSION); return null; }
  return u;
}
function showWhatsNew(u) {
  el('wnVer').textContent = `${cap(u.version)} - ${u.date}`;
  el('wnList').innerHTML = u.short.map(t => `<div class="wrow"><b>+</b><span class="notr">${esc(t)}</span></div>`).join('');
  show('whatsnew');
}
el('wnPlay').onclick = () => { localStorage.setItem(SEEN_KEY, VERSION); hide('whatsnew'); };
el('wnAll').onclick = () => { localStorage.setItem(SEEN_KEY, VERSION); hide('whatsnew'); openHelp(2); };

// ---------- in-game menu and quick start ----------
function openMenu() {
  openPanel(() => ({
    html: `<h3>☰ ${esc(G.company)}</h3>
    <div class="mgrp">${t('Game')}</div>
    <div class="mgrid ${G.rival && typeof openCompanies === 'function' ? 'm3' : ''}">
      <button class="chip" data-a="save">💾 ${t('Save')}</button>
      ${G.rival && typeof openCompanies === 'function' ? `<button class="chip" data-a="co">🏢 ${t('Companies')}</button>` : ''}
      <button class="chip" data-a="title">🏠 ${t('Main menu')}</button>
    </div>
    <div class="mgrp">${t('Settings')}</div>
    <div class="mgrid">
      <button class="chip ${typeof tipsOn !== 'function' || tipsOn() ? 'on' : ''}" data-a="tips">💡 ${t(typeof tipsOn !== 'function' || tipsOn() ? 'Tips: On' : 'Tips: Off')}</button>
      <button class="chip" data-a="lang">🌐 ${LANG_NAMES[LANG]}</button>
      <button class="chip" data-a="exp">📦 ${t('Export game')}</button>
      <button class="chip" data-a="imp">📥 ${t('Import game')}</button>
    </div>
    <div class="mgrp">${t('Help')}</div>
    <div class="mgrid m3">
      <button class="chip" data-a="help">? ${t('Help')}</button>
      <button class="chip" data-a="about">ℹ️ ${t('About us')}</button>
      <button class="chip" data-a="fb">📝 ${t('Feedback')}</button>
    </div>
    <div class="row muted" style="margin-top:8px;font-size:12px">${t('Slot {n} - saves every month and when you leave the game.', { n: SLOT })}<br>${esc(GAME_NAME)} ${esc(VERSION)} · ${esc(STUDIO)}</div>`,
    h: { island: () => openIsland(), co: () => openCompanies(), save: () => save(), help: () => openHelp(0), about: () => openHelp(ABOUT_TAB), title: () => toTitle(), fb: () => sendFeedback(), exp: () => exportGame(), imp: () => importGame(), lang: () => { const k = Object.keys(LANG_NAMES); setLang(k[(k.indexOf(LANG) + 1) % k.length]); }, tips: () => { const on = !tipsOn(); tipsSet(on); toast(on ? '💡 Tips are on' : '💡 Tips are off – you can turn them on again here', 3000); } },
  }));
}
function showHelp() {
  openPanel(() => ({
    html: `<h3>🚂 Welcome, ${esc(G.company)}!</h3>
    <div class="row">It is ${baseYear()}. Build roads and railways and move people and goods to grow your company.</div>
    <div class="row"><b class="acc">1.</b> 🚚 <b>Road</b> → 🚏 build a bus stop in two towns, and 🛣️ road between them if there is none.</div>
    <div class="row"><b class="acc">2.</b> Build a 🏢 <b>Bus depot</b>, tap it, buy a bus and tap the two stops. Freight goes by truck: 📦 goods yards and a 🚚 truck depot.</div>
    <div class="row"><b class="acc">3.</b> 🚂 <b>Trains</b> → 🛤️ track, 🚉 stations and a 🔧 depot. Trains cost more but earn far more on long routes.</div>
    <div class="row muted">More help any time under ☰ → ? Help.</div>
    <button class="big" data-a="close">Let's go!</button>`,
  }));
}

// ---------- ! admin: test games ----------
// A test game starts in a year of your choice with €10 million, in a slot of its own ('T'), so the
// three normal save slots stay as they are.
const TEST_SLOT = 'T', TEST_YEARS = [1930, 1950, 1970, 1990, 2000, 2020];
function openAdmin() {
  el('adYears').innerHTML = TEST_YEARS.map(y => `<button class="gold" data-y="${y}" style="min-height:52px;font-size:18px">${y}</button>`).join('');
  el('adYears').querySelectorAll('[data-y]').forEach(b => b.onclick = () => startTestGame(+b.dataset.y));
  const m = slotMeta(TEST_SLOT);
  el('adCont').innerHTML = m && m.version === SAVE_VERSION
    ? `<div style="font-weight:700;margin-bottom:4px">Your test game</div><div class="mut" style="font-size:13px;margin-bottom:8px">Year ${m.year} - ${fmt(m.money)} - ${m.vehicles} vehicles</div><div class="bar"><button class="gold" id="adPlay" style="flex:1">Play on</button><button id="adDel" style="min-width:90px">Delete</button></div>`
    : '<div class="mut" style="font-size:13px">No test game saved yet.</div>';
  if (el('adPlay')) { el('adPlay').onclick = () => { hide('admin'); playSlot(TEST_SLOT); }; el('adDel').onclick = () => { localStorage.removeItem(SAVE_KEY + TEST_SLOT); localStorage.removeItem(META_KEY + TEST_SLOT); openAdmin(); }; }
  hide('title'); show('admin');
}
function startTestGame(year) {
  hide('admin');
  SLOT = TEST_SLOT; newGame('Test Co. ' + year);
  G.startYear = year; G.money = 10000000; G.loan = 0;
  G.ceo = { name: 'Tester', face: Math.floor(Math.random() * 40) }; G.logo = 0; G.hqUp = 0; G.hqMap = null;
  updateTop(); save(true);
  gameSpeed = 1; enterGame();
  toast(`🧪 Test game from ${year} with ${fmt(G.money)}`, 3000);
  if (typeof startPlace === 'function') setTimeout(() => startPlace('hq'), 400);
}
// the admin page (!) was removed from the title screen when the game went on Google Play
el('adBack').onclick = () => { hide('admin'); show('title'); };

// ---------- exit and Android back button ----------
el('tExit').onclick = () => { if (isAndroid()) window.AndroidApp.exit(); else toast('Close the browser tab to exit'); };
if (!isAndroid()) el('tExit').textContent = 'Exit';
window.onAndroidBack = () => {
  if (!el('whatsnew').classList.contains('hide')) { el('wnPlay').click(); return true; }
  if (!el('confirm').classList.contains('hide')) { el('cfCancel').click(); return true; }
  if (!el('nameBox').classList.contains('hide')) { el('nmOk').click(); return true; }
  if (inGame && moveQueue.length) { autoPlaceMove(); return true; }
  if (!el('help').classList.contains('hide')) { closeHelp(); return true; }
  if (!el('newgame').classList.contains('hide')) { el('ngBack').click(); return true; }
  if (!el('admin').classList.contains('hide')) { el('adBack').click(); return true; }
  if (!el('title').classList.contains('hide')) return false; // leave the app
  if (pick) { endPick(); return true; }
  if (panelRender) { closePanel(); return true; }
  toTitle(); return true;
};
document.addEventListener('visibilitychange', () => { if (document.hidden && inGame) save(true); });

// ---------- startup ----------
resize();
if (document.fonts) document.fonts.ready.then(resize);
drawLogo();
el('tVer').textContent = `${VERSION}  -  saves as you play`;
speed = 0;
renderSlots();
const due = whatsNewDue(); if (due) showWhatsNew(due);
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

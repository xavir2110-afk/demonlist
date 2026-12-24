const allDemons = [
  { rank: 1, name: "BuTiTi II", author: "JonathanGD", difficulty: "Insane Demon", diffClass: "insane", points: 250, image: "images/butiti2.jpg", tags: ["XL", "Dual", "Memory"], section: "main" },
  { rank: 2, name: "Future Funk II", author: "JonathanGD", difficulty: "Insane Demon", diffClass: "insane", points: 235, image: "images/future2.jpeg", tags: ["XL", "High Stress"], section: "main" },
  { rank: 3, name: "Megalovania", author: "ETERNASWIPVMAX", difficulty: "Hard Demon", diffClass: "hard", points: 220, image: "images/megalovania.jpeg", tags: ["Hard Demon", "Boss"], section: "main" },
  { rank: 4, name: "Last Breath", author: "Creator", difficulty: "Hard Demon", diffClass: "hard", points: 205, image: "images/lastbreath.jpeg", tags: ["Hard Demon"], section: "main" },
  { rank: 5, name: "Future Funk", author: "JonathanGD", difficulty: "Hard Demon", diffClass: "hard", points: 190, image: "images/future.jpeg", tags: ["XL", "Timing"], section: "main" },
  { rank: 6, name: "Nine Circles", author: "Zobros", difficulty: "Hard Demon", diffClass: "hard", points: 180, image: "images/nine.jpeg", tags: ["Wave Focus", "Flashes"], section: "main" },
  { rank: 7, name: "Cosmic Dopamine", author: "Morpho", difficulty: "Hard Demon", diffClass: "hard", points: 170, image: "images/cosmic.jpeg", tags: ["Fast-Paced", "Flow"], section: "main" },
  { rank: 8, name: "starShip Showdown", author: "GMDDEEPSPACE", difficulty: "Hard Demon", diffClass: "hard", points: 160, image: "images/star.jpeg", tags: ["Bossfight", "Ship", "Fast"], section: "main" },
  { rank: 9, name: "Lava Temple", author: "Michigun", difficulty: "Medium Demon", diffClass: "medium", points: 150, image: "images/lava.jpeg", tags: ["Timing", "Triples"], section: "main" },
  { rank: 10, name: "Grief Easy", author: "Layout", difficulty: "Easy Demon", diffClass: "easy", points: 145, image: "images/grief.jpeg", tags: ["Nerfed"], section: "main" },

  { rank: 11, name: "Bloudeleuste", author: "Creator", difficulty: "Hard Demon", diffClass: "hard", points: 140, image: "images/bloudeleuste.jpeg", tags: ["Hard Demon"], section: "extended" },
  { rank: 12, name: "Troll Madness", author: "Zyphur", difficulty: "Hard Demon", diffClass: "hard", points: 135, image: "images/troll.jpeg", tags: ["Memory", "Gimmick"], section: "extended" },
  { rank: 13, name: "Bims Level", author: "Bimms", difficulty: "Medium Demon", diffClass: "medium", points: 132, image: "images/bims.jpeg", tags: ["Classic"], section: "extended" },
  { rank: 14, name: "Ultra Violence", author: "Xender Game", difficulty: "Medium Demon", diffClass: "medium", points: 130, image: "images/violence.jpeg", tags: ["Bossfight", "Effect"], section: "extended" },
  { rank: 15, name: "B", author: "Motleyorc", difficulty: "Medium Demon", diffClass: "medium", points: 120, image: "images/b.jpeg", tags: ["Boss", "Spider"], section: "extended" },
  { rank: 16, name: "nantendo", author: "Subwoofer", difficulty: "Medium Demon", diffClass: "medium", points: 115, image: "images/nantendo.jpeg", tags: ["Minigames"], section: "extended" },
  { rank: 17, name: "Living Open", author: "Maffaka", difficulty: "Medium Demon", diffClass: "medium", points: 110, image: "images/open.jpeg", tags: ["Classic"], section: "extended" },
  { rank: 18, name: "Verity", author: "Serponge", difficulty: "Medium Demon", diffClass: "medium", points: 105, image: "images/verity.jpeg", tags: ["Consistency"], section: "extended" },
  { rank: 19, name: "Skeletal Shenanigans", author: "Yoreid", difficulty: "Medium Demon", diffClass: "medium", points: 100, image: "images/skeletal.jpeg", tags: ["Platformer"], section: "extended" },
  { rank: 20, name: "Under World", author: "Hfcred", difficulty: "Medium Demon", diffClass: "medium", points: 95, image: "images/under.jpeg", tags: ["Fast"], section: "extended" },
  { rank: 21, name: "SAkupen Egg", author: "Nev", difficulty: "Medium Demon", diffClass: "medium", points: 90, image: "images/sakupen.jpeg", tags: ["Wave"], section: "extended" },
  { rank: 22, name: "Iodine", author: "Sr3k", difficulty: "Medium Demon", diffClass: "medium", points: 85, image: "images/iodone.jpeg", tags: ["Megacollab"], section: "extended" },
  { rank: 23, name: "Decode", author: "Rek3dge", difficulty: "Medium Demon", diffClass: "medium", points: 80, image: "images/decode.jpeg", tags: ["Wave", "UFO"], section: "extended" },
  { rank: 24, name: "Retro Circles", author: "Nacho21", difficulty: "Medium Demon", diffClass: "medium", points: 75, image: "images/retro.jpeg", tags: ["Flashes"], section: "extended" },
  { rank: 25, name: "Mr Crazyhandz", author: "Extoplasm", difficulty: "Medium Demon", diffClass: "medium", points: 70, image: "images/mr.jpeg", tags: ["Boss"], section: "extended" },
  { rank: 26, name: "The Long Walk Home", author: "Renn241", difficulty: "Medium Demon", diffClass: "medium", points: 65, image: "images/home.jpeg", tags: ["XL"], section: "extended" },
  { rank: 27, name: "Anastasia", author: "Alkali", difficulty: "Medium Demon", diffClass: "medium", points: 60, image: "images/ana.jpeg", tags: ["Sync"], section: "extended" },
  { rank: 28, name: "Mastermind", author: "Gear", difficulty: "Medium Demon", diffClass: "medium", points: 55, image: "images/mastermind.jpeg", tags: ["Memory"], section: "extended" },
  { rank: 29, name: "The Dead Moon", author: "Yrmx", difficulty: "Medium Demon", diffClass: "medium", points: 50, image: "images/thedeadmoon.jpeg", tags: ["Effect"], section: "extended" },
  { rank: 30, name: "Bloudefabe", author: "MrSpachetti", difficulty: "Hard Demon", diffClass: "hard", points: 48, image: "images/bloudefabe.jpeg", tags: ["Design", "Top"], section: "extended" },
  { rank: 31, name: "Ride", author: "Endlevel", difficulty: "Medium Demon", diffClass: "medium", points: 45, image: "images/ride.jpeg", tags: ["3D", "Gimmick"], section: "extended" },
  { rank: 32, name: "Broken", author: "Creator", difficulty: "Easy Demon", diffClass: "easy", points: 42, image: "images/broken.jpeg", tags: ["Easy Demon"], section: "extended" },
  { rank: 33, name: "Death Moon", author: "Caustic", difficulty: "Easy Demon", diffClass: "easy", points: 40, image: "images/deadmoon.jpeg", tags: ["Classic"], section: "extended" },
  { rank: 34, name: "Dark Yangire", author: "Creator", difficulty: "Easy Demon", diffClass: "easy", points: 38, image: "images/darkyangire.jpeg", tags: ["Easy Demon"], section: "extended" },
  { rank: 35, name: "Unnamed", author: "Sydorf", difficulty: "Easy Demon", diffClass: "easy", points: 36, image: "images/unnamed.jpeg", tags: ["Memory"], section: "extended" },

  { rank: 36, name: "Lonely Path", author: "Zyphur", difficulty: "Easy Demon", diffClass: "easy", points: 34, image: "images/loly.jpeg", tags: ["Easy Demon"], section: "legacy" },
  { rank: 37, name: "Cineribus", author: "Creator", difficulty: "Easy Demon", diffClass: "easy", points: 30, image: "images/cineribus.jpeg", tags: ["Easy Demon"], section: "legacy" },
  { rank: 38, name: "Cataclysm", author: "Gcboy", difficulty: "Easy Demon", diffClass: "easy", points: 28, image: "images/cata.jpeg", tags: ["Easy Version"], section: "legacy" },
  { rank: 39, name: "Deadlocked", author: "RobTop", difficulty: "Easy Demon", diffClass: "easy", points: 27, image: "images/deadlocked.jpg", tags: ["Official"], section: "legacy" },
  { rank: 40, name: "Deathfunk", author: "IIINEPTUNEIII", difficulty: "Easy Demon", diffClass: "easy", points: 26, image: "images/death.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 41, name: "Fusion Flare", author: "Skitten", difficulty: "Easy Demon", diffClass: "easy", points: 25, image: "images/fusion.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 42, name: "Beautiful Chaos", author: "Darnoc2", difficulty: "Easy Demon", diffClass: "easy", points: 24, image: "images/chaos.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 43, name: "Speed of Light", author: "TheRealSalad", difficulty: "Easy Demon", diffClass: "easy", points: 23, image: "images/speed.jpeg", tags: ["Fast"], section: "legacy" },
  { rank: 44, name: "Invisible Clubstep", author: "J4cky", difficulty: "Easy Demon", diffClass: "easy", points: 21, image: "images/invisible.jpeg", tags: ["Memory"], section: "legacy" },
  { rank: 45, name: "Forbidden", author: "Sander", difficulty: "Easy Demon", diffClass: "easy", points: 20, image: "images/forbidden.jpeg", tags: ["Sync"], section: "legacy" },
  { rank: 46, name: "Freedom", author: "Mrpps", difficulty: "Easy Demon", diffClass: "easy", points: 19, image: "images/freedom.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 47, name: "I Made This 4 Fun", author: "Z3R3P", difficulty: "Easy Demon", diffClass: "easy", points: 18, image: "images/imade.jpeg", tags: ["Gimmick"], section: "legacy" },
  { rank: 48, name: "The Tower", author: "16Lord", difficulty: "Easy Demon", diffClass: "easy", points: 17, image: "images/thetower.jpeg", tags: ["Platformer"], section: "legacy" },
  { rank: 49, name: "Black Reaper", author: "Anya21", difficulty: "Easy Demon", diffClass: "easy", points: 15, image: "images/blackreaper.jpeg", tags: ["Dark"], section: "legacy" },
  { rank: 50, name: "Speed of Light II", author: "TheRealSalex", difficulty: "Easy Demon", diffClass: "easy", points: 14, image: "images/speed2.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 51, name: "We The People", author: "Umbraleviathan", difficulty: "Easy Demon", diffClass: "easy", points: 13, image: "images/wethepeople.jpeg", tags: ["Gimmick"], section: "legacy" },
  { rank: 52, name: "Black Reaper (Alt)", author: "Viprin", difficulty: "Easy Demon", diffClass: "easy", points: 12, image: "images/black.jpeg", tags: ["Dark"], section: "legacy" },
  { rank: 53, name: "Havoc", author: "Pocke", difficulty: "Easy Demon", diffClass: "easy", points: 11, image: "images/havoc.jpeg", tags: ["Flow"], section: "legacy" },
  { rank: 54, name: "The Farewell", author: "JonathanGD", difficulty: "Easy Demon", diffClass: "easy", points: 10, image: "images/thefarewell.jpeg", tags: ["Design"], section: "legacy" },
  { rank: 55, name: "Speedway", author: "BuiltInMacro", difficulty: "Easy Demon", diffClass: "easy", points: 9, image: "images/speedway.jpeg", tags: ["Speed"], section: "legacy" },
  { rank: 56, name: "Star Zero", author: "Lillyvx", difficulty: "Easy Demon", diffClass: "easy", points: 8, image: "images/starzero.jpeg", tags: ["Effect"], section: "legacy" },
  { rank: 57, name: "Red Alert", author: "Eon", difficulty: "Easy Demon", diffClass: "easy", points: 7, image: "images/redalert.jpeg", tags: ["Timing"], section: "legacy" },
  { rank: 58, name: "Error", author: "Iisane", difficulty: "Medium Demon", diffClass: "medium", points: 6, image: "images/error.jpeg", tags: ["Memory"], section: "legacy" },
  { rank: 59, name: "Demon Jumper", author: "Playererer", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/demonjumper.jpeg", tags: ["Old School"], section: "legacy" },
  { rank: 60, name: "Ultimate Circles", author: "IIIRULASIII", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/ultimatecircles.jpeg", tags: ["Wave"], section: "legacy" },
  { rank: 61, name: "Theory of Everything 2", author: "RobTop", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/toe2.jpg", tags: ["Official"], section: "legacy" },
  { rank: 62, name: "Clubstep", author: "RobTop", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/clubtep.jpeg", tags: ["Official"], section: "legacy" },
  { rank: 63, name: "Extinction", author: "Haon", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/Extinction.jpeg", tags: ["Gauntlet"], section: "legacy" },
  { rank: 64, name: "Dear Nostalgists", author: "TriAxis", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/dear.jpeg", tags: ["XL", "Bugs"], section: "legacy" },
  { rank: 65, name: "Change of Scene", author: "Bli", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/changeofscene.jpeg", tags: ["Masterpiece"], section: "legacy" },
  { rank: 66, name: "X", author: "TriAxis", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/x.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 67, name: "Vaped", author: "Creator", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/vaped.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 68, name: "Problematic", author: "Dhafin", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/problematic.jpeg", tags: ["Wave"], section: "legacy" },
  { rank: 69, name: "Weird", author: "Llertt", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/weird.jpeg", tags: ["Memory"], section: "legacy" },
  { rank: 70, name: "Time Pressure", author: "AeonAir", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/time.jpeg", tags: ["Timing"], section: "legacy" },
  { rank: 71, name: "Petal Patch", author: "Chotstav", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/petal.jpeg", tags: ["Nature"], section: "legacy" },
  { rank: 72, name: "Glorious Fortress", author: "Bli", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/gf.jpeg", tags: ["Epic"], section: "legacy" },
  { rank: 73, name: "Sky Realm", author: "TheRealDarnoc", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/sky.jpeg", tags: ["Air"], section: "legacy" },
  { rank: 74, name: "Blue Hell", author: "LaZye", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/bruehell.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 75, name: "xStep v2", author: "IIINEPTUNEIII", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/xstep2.jpeg", tags: ["v2 Series"], section: "legacy" },
  { rank: 76, name: "Lights and Thunder", author: "Lyndo", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/hunder.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 77, name: "Crescendo", author: "Mask463", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/cresendo.jpeg", tags: ["Classic"], section: "legacy" },
  { rank: 78, name: "Ultra Paracosm", author: "IIIRULASIII", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/ultra.jpeg", tags: ["Wave"], section: "legacy" },
  { rank: 79, name: "Speed Racer", author: "ZenthicAlpha", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/speedracer.jpeg", tags: ["Easy"], section: "legacy" },
  { rank: 80, name: "I Spy With My Little Eye", author: "Voxicat", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/ispy.jpeg", tags: ["Effects"], section: "legacy" },
  { rank: 81, name: "What Is It", author: "Booglee", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/whatisit.jpeg", tags: ["Fun"], section: "legacy" },
  { rank: 82, name: "Shiver", author: "SpKale", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/shiver.jpeg", tags: ["Cold"], section: "legacy" },
  { rank: 83, name: "Phjork", author: "Cerufiffy", difficulty: "Medium Demon", diffClass: "medium", points: 5, image: "images/phjork.jpeg", tags: ["Fast"], section: "legacy" },
  { rank: 84, name: "Demon Mixed", author: "Realogani", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/demonmixed.jpeg", tags: ["Free Demon"], section: "legacy" },
  { rank: 85, name: "Platinum Adventure", author: "JerryMan", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/platinum adventura.jpeg", tags: ["Free Demon"], section: "legacy" },
  { rank: 86, name: "If Sonic Wave Was Easy", author: "Layout", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/ifsonicwave.jpeg", tags: ["Nerfed"], section: "legacy" },
  { rank: 87, name: "The Nightmare", author: "Jax", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/thenightmare.jpeg", tags: ["First Demon"], section: "legacy" },
  { rank: 88, name: "The Lightning Road", author: "Timeless Real", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/theroad.jpeg", tags: ["First Demon"], section: "legacy" },
  { rank: 89, name: "Abcdefghijklmnopqrs", author: "NeoSweet", difficulty: "Easy Demon", diffClass: "easy", points: 5, image: "images/abcde.jpeg", tags: ["Secret Way"], section: "legacy" }
];

const verifiedGdIds = new Map([
  [1, 37259527], [2, 59626284], [3, 15427055], [5, 44062068], [6, 4284013],
  [8, 43646211], [9, 4727649], [14, 60887211], [15, 34085027], [17, 96716452],
  [18, 18834999], [19, 118509879], [22, 85695827], [23, 2997354], [24, 14000484],
  [26, 76582313], [31, 34585270], [33, 8660411], [40, 764038], [41, 41268707],
  [43, 5098465], [46, 29247995], [47, 92716951], [48, 88090137], [49, 84800021],
  [53, 61737998], [55, 93195503], [58, 56455318], [63, 38427291], [64, 18735780],
  [65, 90475473], [66, 17235008], [68, 7116121], [70, 897837], [73, 214523],
  [75, 341613], [77, 186646], [79, 3543219], [81, 61348317], [82, 56210242],
  [83, 56587109], [87, 13519], [88, 55520], [89, 45932196]
]);

const doomsdayTagSequence = [
  { level: "BuTiTi II", tag: "Dual" },
  { level: "Dear Nostalgists", tag: "Bugs" },
  { level: "Deadlocked", tag: "Official" }
];

allDemons.forEach(demon => {
  demon.gdId = verifiedGdIds.get(demon.rank) || null;
});

let currentSection = "main";

function renderDemons(section) {
  const container = document.getElementById("demon-list");
  container.innerHTML = "";

  const filteredDemons = allDemons.filter(d => d.section === section);

  filteredDemons.forEach((demon) => {
    const card = document.createElement("div");
    card.className = "demon-card";
    card.classList.add(`difficulty-${demon.diffClass}`);
    card.style.setProperty("--level-image", `url("${demon.image}")`);
    if (demon.rank <= 5) card.classList.add("top-rank", `rank-${demon.rank}`);

    const tagsHTML = demon.tags.map(tag => {
      const step = doomsdayTagSequence.findIndex(target => target.level === demon.name && target.tag === tag);
      const secretStep = step === -1 ? "" : ` data-doomsday-step="${step}" tabindex="0" role="button"`;
      return `<span class="tag"${secretStep}>${tag}</span>`;
    }).join("");

    card.innerHTML = `
      <div class="rank">#${demon.rank}<span class="rank-medal" aria-hidden="true"></span></div>
      <img src="${demon.image}" alt="${demon.name}" class="thumbnail" onerror="this.onerror=null; this.src='https://via.placeholder.com/110x65/1f2833/66fcf1?text=GD+Demon';">
      <div class="info">
        <h2>${demon.name}</h2>
        <div class="publisher">Publicado por <span>${demon.author}</span></div>
        <div class="tags">${tagsHTML}</div>
      </div>
      <div class="card-right">
        <div class="difficulty ${demon.diffClass}">${demon.difficulty}</div>
        <div class="points-badge">+${demon.points} PTS</div>
        <div class="gd-id-badge">${demon.gdId ? `GD ID #${demon.gdId}` : "ID sin verificar"}</div>
      </div>
    `;

    container.appendChild(card);
  });
}

function advanceDoomsdaySequence(currentStep, clickedStep) {
  if (clickedStep === currentStep) return currentStep + 1;
  return clickedStep === 0 ? 1 : 0;
}

function initDoomsdaySecret(container) {
  const overlay = document.getElementById("doomsday-overlay");
  const closeButton = document.getElementById("doomsday-close");
  if (!overlay || !closeButton) return;

  let step = 0;
  let lastTag = null;

  function activateTag(tag) {
    lastTag = tag;
    step = advanceDoomsdaySequence(step, Number(tag.dataset.doomsdayStep));
    if (step === doomsdayTagSequence.length) {
      step = 0;
      openSecret();
    }
  }

  function closeSecret() {
    overlay.classList.remove("is-playing");
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("doomsday-open");
    if (lastTag?.isConnected) lastTag.focus();
  }

  function openSecret() {
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("doomsday-open");
    overlay.classList.remove("is-playing");
    requestAnimationFrame(() => overlay.classList.add("is-playing"));
    closeButton.focus();
  }

  container.addEventListener("click", event => {
    const tag = event.target.closest?.("[data-doomsday-step]");
    if (!tag) return;
    activateTag(tag);
  });
  container.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const tag = event.target.closest?.("[data-doomsday-step]");
    if (!tag) return;
    event.preventDefault();
    activateTag(tag);
  });

  closeButton.addEventListener("click", closeSecret);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeSecret();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !overlay.hidden) closeSecret();
  });
}

function switchList(section) {
  currentSection = section;

  const buttons = document.querySelectorAll('.nav-btn');
  buttons.forEach(btn => btn.classList.remove('active'));

  const title = document.getElementById("list-title");
  const subtitle = document.getElementById("list-subtitle");

  if (section === "main") {
    buttons[0].classList.add('active');
    title.innerText = "MAIN LIST";
    subtitle.innerText = "Los niveles más difíciles de la colección (#1 - #10)";
  } else if (section === "extended") {
    buttons[1].classList.add('active');
    title.innerText = "EXTENDED LIST";
    subtitle.innerText = "Niveles de dificultad media y alta (#11 - #35)";
  } else if (section === "legacy") {
    buttons[2].classList.add('active');
    title.innerText = "LEGACY LIST";
    subtitle.innerText = "Niveles clásicos y Easy Demons (#36 - #89)";
  }

  renderDemons(section);
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("demon-list");
    if (container) {
      switchList("main");
      initDoomsdaySecret(container);
    }
  });
}

if (typeof module !== "undefined") {
  module.exports = { advanceDoomsdaySequence, allDemons, doomsdayTagSequence };
}
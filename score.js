// ---------- SETUP ----------
function updateTossOptions() {
  const team1 = document.getElementById("team1").value;
  const team2 = document.getElementById("team2").value;
  const tossSelect = document.getElementById("tossWinner");

  tossSelect.innerHTML = '<option value="">Select Toss Winner</option>';

  if (team1) {
    const opt1 = document.createElement("option");
    opt1.value = team1;
    opt1.text = team1;
    tossSelect.appendChild(opt1);
  }

  if (team2) {
    const opt2 = document.createElement("option");
    opt2.value = team2;
    opt2.text = team2;
    tossSelect.appendChild(opt2);
  }
}

function addCommentary(text) {
  const match = loadMatch();
  match.commentary.push(text);
  saveMatch(match);
}

function startMatch() {
  const team1 = document.getElementById("team1").value;
  const team2 = document.getElementById("team2").value;

  const tossWinner = document.getElementById("tossWinner").value;
  const tossDecision = document.getElementById("tossDecision").value;

  const overs = parseInt(document.getElementById("overs").value);

  const match = {
    teams: [team1, team2],
    maxOvers: overs,
    innings: [
      createInnings(team1, team2),
      createInnings(team2, team1)
    ],
    currentInnings: 0,
    commentary: []
  };

  localStorage.setItem("match", JSON.stringify(match));
  location.href = "live.html";
}

function createInnings(bat, bowl) {
  return {
    batting: bat,
    bowling: bowl,
    runs: 0,
    wickets: 0,
    balls: 0,
    batters: [],
    bowlers: [],
    strike: null,
    nonStrike: null,
    bowler: null
  };
}

// ---------- LIVE ----------
function loadMatch() {
  return JSON.parse(localStorage.getItem("match"));
}

function saveMatch(match) {
  localStorage.setItem("match", JSON.stringify(match));
}

function initLive() {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  if (!inn.strike) {
    inn.strike = prompt("Strike batter:");
    inn.nonStrike = prompt("Non-strike batter:");
    inn.bowler = prompt("Bowler:");
    inn.batters.push(newBatter(inn.strike), newBatter(inn.nonStrike));
    inn.bowlers.push(newBowler(inn.bowler));
    saveMatch(match);
  }

  updateLiveUI();
}

function newBatter(name) {
  return { name, runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
}

function newBowler(name) {
  return { name, balls: 0, runs: 0, wickets: 0 };
}

function checkInningsEnd(match, inn) {
  const totalBalls = match.maxOvers * 6;

  if (inn.balls >= totalBalls || inn.wickets === 10) {

    // If first innings → switch to second
    if (match.currentInnings === 0) {
      match.currentInnings = 1;

      const nextInn = match.innings[1];
      alert("Innings Break! Second innings begins.");

      nextInn.strike = prompt("Strike batter:");
      nextInn.nonStrike = prompt("Non-strike batter:");
      nextInn.bowler = prompt("Bowler:");

      nextInn.batters.push(
        newBatter(nextInn.strike),
        newBatter(nextInn.nonStrike)
      );
      nextInn.bowlers.push(newBowler(nextInn.bowler));

      saveMatch(match);
      updateLiveUI();
      return true;
    }

    // If second innings → match over
    saveMatch(match);
    location.href = "summary.html";
    return true;
  }

  return false;
}

function addRuns(r) {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  const batter = inn.batters.find(b => b.name === inn.strike);
  const bowler = inn.bowlers.find(b => b.name === inn.bowler);

  batter.runs += r;
  batter.balls++;
  if (r === 4) batter.fours++;
  if (r === 6) batter.sixes++;

  bowler.runs += r;
  bowler.balls++;

  inn.runs += r;
  inn.balls++;
  
  const over = Math.floor((inn.balls - 1) / 6);
  const ball = ((inn.balls - 1) % 6) + 1;
  addCommentary(`${over}.${ball} ${inn.bowler} to ${inn.strike}, ${r} run(s)`);

  if (r % 2 === 1) swapStrike(inn);

  if (inn.balls % 6 === 0) endOver(inn);

  if (checkInningsEnd(match, inn)) return;

  if (
    match.currentInnings === 1 &&
    inn.runs >= match.innings[0].runs + 1
  ) {
      saveMatch(match);
      location.href = "summary.html";
      return;
    }

  saveMatch(match);
  updateLiveUI();
}

function addWide() {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  const bowler = inn.bowlers.find(b => b.name === inn.bowler);

  inn.runs += 1;
  bowler.runs += 1;

  saveMatch(match);
  updateLiveUI();
}

function addNoBall() {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  const bowler = inn.bowlers.find(b => b.name === inn.bowler);

  inn.runs += 1;
  bowler.runs += 1;

  const batRuns = parseInt(prompt("Runs scored off no-ball (0,1,2,3,4,6):")) || 0;

  if (batRuns > 0) {
    const batter = inn.batters.find(b => b.name === inn.strike);

    batter.runs += batRuns;
    if (batRuns === 4) batter.fours++;
    if (batRuns === 6) batter.sixes++;

    inn.runs += batRuns;
    bowler.runs += batRuns;

    if (batRuns % 2 === 1) swapStrike(inn);
  }

  saveMatch(match);
  updateLiveUI();
}

function addWicket() {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  const batter = inn.batters.find(b => b.name === inn.strike);
  batter.out = true;

  inn.wickets++;
  inn.balls++;

  const bowler = inn.bowlers.find(b => b.name === inn.bowler);
  bowler.wickets++;
  bowler.balls++;

  addCommentary(`${over}.${ball} ${inn.bowler} to ${inn.strike}, OUT`);

  inn.strike = prompt("New batter:");
  inn.batters.push(newBatter(inn.strike));

  if (inn.balls % 6 === 0) endOver(inn);

  if (checkInningsEnd(match, inn)) return;

  if (
  match.currentInnings === 1 &&
  (inn.wickets === 10 || inn.balls === 12)
  ) {
      saveMatch(match);
      location.href = "summary.html";
      return;
    }

  saveMatch(match);
  updateLiveUI();
}

function addRunOut() {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  const runs = parseInt(document.getElementById("runoutRuns").value) || 0;

  const bowler = inn.bowlers.find(b => b.name === inn.bowler);
  let outBatter;

  // Decide who is out
  if (runs % 2 === 0) {
    outBatter = inn.strike;
  } else {
    outBatter = inn.nonStrike;
  }

  // Add runs
  inn.runs += runs;
  bowler.runs += runs;

  if (runs > 0) {
    const batter = inn.batters.find(b => b.name === inn.strike);
    batter.runs += runs;
    batter.balls++;
    if (runs % 2 === 1) swapStrike(inn);
  }

  // Wicket
  const outPlayer = inn.batters.find(b => b.name === outBatter);
  outPlayer.out = true;

  inn.wickets++;
  inn.balls++;
  bowler.balls++;

  const newBatter = prompt("New batter:");
  inn.strike = newBatter;
  inn.batters.push(newBatterObj(newBatter));

  if (checkInningsEnd(match, inn)) return;

  saveMatch(match);
  updateLiveUI();
}

function swapStrike(inn) {
  [inn.strike, inn.nonStrike] = [inn.nonStrike, inn.strike];
}

function endOver(inn) {
  swapStrike(inn);
  inn.bowler = prompt("New bowler:");
  inn.bowlers.push(newBowler(inn.bowler));
}

function calculateCRR(runs, balls) {
  if (balls === 0) return "0.00";
  return (runs / (balls / 6)).toFixed(2);
}

function calculateRRR(target, runs, balls) {
  const totalBalls = loadMatch().maxOvers * 6;
  const ballsLeft = totalBalls - balls;

  if (ballsLeft <= 0) return "0.00";

  const runsNeeded = target - runs;
  if (runsNeeded <= 0) return "0.00";

  return (runsNeeded / (ballsLeft / 6)).toFixed(2);
}

function updateLiveUI() {
  const match = loadMatch();
  const inn = match.innings[match.currentInnings];

  const overs = `${Math.floor(inn.balls / 6)}.${inn.balls % 6}`;

  document.getElementById("scoreDisplay").innerText =
    `${inn.batting} ${inn.runs}/${inn.wickets} (${overs})`;

  const strike = inn.batters.find(b => b.name === inn.strike);
  const non = inn.batters.find(b => b.name === inn.nonStrike);

  document.getElementById("strikeRow").innerHTML =
    `<td>${strike.name}*</td><td>${strike.runs}</td><td>${strike.balls}</td><td>${strike.fours}</td><td>${strike.sixes}</td>`;

  document.getElementById("nonStrikeRow").innerHTML =
    `<td>${non.name}</td><td>${non.runs}</td><td>${non.balls}</td><td>${non.fours}</td><td>${non.sixes}</td>`;

  document.getElementById("bowler").innerText =
    `Bowler: ${inn.bowler}`;

  // -------- CRR / RRR ----------
  const crr = calculateCRR(inn.runs, inn.balls);
  let rateText = `CRR: ${crr}`;

  // RRR only in second innings
  if (match.currentInnings === 1) {
    const target = match.innings[0].runs + 1;
    const rrr = calculateRRR(target, inn.runs, inn.balls);
    rateText += ` | RRR: ${rrr}`;
  }

  document.getElementById("rateDisplay").innerText = rateText;

  const commDiv = document.getElementById("commentary");
  commDiv.innerHTML = match.commentary
    .slice(-10)
    .reverse()
    .map(c => `<div>${c}</div>`)
    .join("");

}

// ---------- SCORECARD ----------
function loadScorecard() {
  const match = loadMatch();
  let html = "";
  match.innings.forEach(i => {
    html += `<h3>${i.batting}</h3>`;
    i.batters.forEach(b => {
      html += `${b.name} - ${b.runs} (${b.balls})<br>`;
    });
  });
  document.getElementById("batting").innerHTML = html;
}

function loadBowling() {
  const match = loadMatch();
  let html = "";
  match.innings.forEach(i => {
    i.bowlers.forEach(b => {
      html += `${b.name} - ${b.wickets}/${b.runs}<br>`;
    });
  });
  document.getElementById("bowling").innerHTML = html;
}

// ---------- SUMMARY ----------
function showResult() {
  const match = loadMatch();
  const inn1 = match.innings[0];
  const inn2 = match.innings[1];

  let resultText = "";

  if (inn2.runs > inn1.runs) {
    const wicketsLeft = 10 - inn2.wickets;
    const ballsLeft = match.maxOvers * 6 - inn2.balls;
    resultText = `${inn2.batting} wins by ${wicketsLeft} wickets (${ballsLeft} balls left)!`;
  } 
  else if (inn2.runs < inn1.runs) {
    resultText = `${inn1.batting} wins by ${inn1.runs - inn2.runs} runs!`;
  } 
  else {
    resultText = `Match Tied!`;
  }

  document.getElementById("result").innerText = resultText;
}

function resetMatch() {
  localStorage.clear();
  location.href = "setup.html";
}

// ---------- AUTO LOAD ----------
if (location.pathname.includes("live")) initLive();
if (location.pathname.includes("scorecard")) {
  loadScorecard();
  loadBowling();
}
if (location.pathname.includes("summary")) showResult();

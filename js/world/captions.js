// Deck-style text for every click: a glass card in the lower-left with the slide's
// heading and key points, so the audience can read along. T hides/shows it.

const C = [
  ['Somewhere in a lab…', 'A lab like no other', []],
  ['Somewhere in a lab…', 'Every rat here grows a human organ', ['A heart. A kidney. A lung. An ear.', 'Grown inside animals, using human cells.']],
  ['Jobs of the future', 'ORGAN FARMER', ['Growing human organs inside animals, to order.']],
  ['Wait… what kind of farmer?', '“Farmer” usually means cows and corn', ['Howdy!']],
  ['Wait… what kind of farmer?', 'Not that kind of farmer', ['We mean the kind that grows organs in a lab.']],
  ['Wait… what kind of farmer?', 'Security!', []],
  ['Wait… what kind of farmer?', '“But I grow CORN!”', []],
  ['So what is an organ farmer?', 'Part scientist, part farmer', ['Raises animals that grow human organs for patients.']],
  ['The problem', 'Inside the data', []],
  ['The problem', '100,000+ Americans waiting', ['…for an organ transplant, right now.']],
  ['The problem', 'Not enough donors', ['+1 person added every 8–10 minutes.', '13 people die every day while waiting.']],
  ['It’s already happening · 1997', 'The “ear mouse”', ['Ear-shaped cartilage grown under a mouse’s skin.', 'Not a real ear, but it shocked the world.']],
  ['It’s already happening · 2017', 'Mouse pancreas grown in a rat', ['Put into diabetic mice: controlled blood sugar for 370 days.']],
  ['It’s already happening · 2023', 'Human-cell kidneys in pig embryos', ['Rats are too small, so research scaled up to pigs.']],
  ['It’s already happening · 2025', 'Tim Andrews: gene-edited pig kidney', ['Lived 271 days with it.', 'Switching off the MAVS gene helps human cells survive.']],
  ['It’s already happening · today', 'Ultra-clean pig farm, Virginia', ['$75–100M facility · ~125 organs a year.', 'FDA clinical trials underway.']],
  ['Why organ farms? · 1', 'Access', ['No more waiting lists. Organs are grown to order.']],
  ['Why organ farms? · 2', 'Your own cells', ['Made from the patient’s own cells, so much less rejection.']],
  ['Why organ farms? · 3', 'Cheaper long-term', ['Dialysis ≈ $94,000 a year. Organ ≈ $1M (reported).', 'Pays for itself in about 10 years.']],
  ['Why organ farms? · 4', 'Ends the black market', ['WHO: 5–10% of kidney transplants involve trafficking.']],
  ['The business', 'How an organ farm works', ['Order → patient cells → stem cells → CRISPR “empty slot” → inject → grow.']],
  ['The business', 'Delivered, and paid', ['Harvested and shipped to the hospital.', 'The hospital pays the farm.']],
  ['The job', 'Organ Farmer · by the 2040s', ['A real job, probably within your lifetime.']],
  ['The job · daily tasks', 'What they do every day', ['Monitor the growing organs · keep the farm sterile', 'Care for the animals · handle hospital orders']],
  ['The job · skills', 'What you need to know', ['Biology & genetics (CRISPR) · veterinary care', 'Data & AI · ethics']],
  ['The job · education', 'How to get there', ['Biotech or vet-science degree + lab certification.', 'Closest today: animal technician (≈ $45–51k/yr).']],
  ['The big question', 'A drug… or a human organ?', ['Pig organs are regulated like a drug.', 'Selling human organs is illegal (NOTA, 1984). Undecided.']],
  ['Meanwhile…', '“I’m certified now.”', []],
  ['Meanwhile…', '(facepalm)', []],
  ['The future', 'They won’t grow crops.', ['They’ll grow… you.']],
  ['Organ Farmer · Jobs of the Future', 'Thank you! Questions?', []],
];

export function createCaptions() {
  const el = document.createElement('div');
  el.id = 'caption';
  el.innerHTML = '<div class="k"></div><div class="h"></div><ul></ul>';
  document.getElementById('overlay').appendChild(el);
  let hidden = false, timer = 0;
  return {
    show(i) {
      const c = C[i];
      clearTimeout(timer);
      el.classList.remove('on');
      if (!c || i === 2 || i >= 30) return; // the title and credits have their own big text
      timer = setTimeout(() => {
        el.querySelector('.k').textContent = c[0];
        el.querySelector('.h').textContent = c[1];
        el.querySelector('ul').innerHTML = c[2].map((s) => `<li>${s}</li>`).join('');
        el.classList.toggle('on', !hidden);
      }, 180);
    },
    toggle() { hidden = !hidden; el.classList.toggle('on', !hidden && !!el.querySelector('.h').textContent); },
  };
}

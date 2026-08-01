const VAT_RATE = 0.19;

const fullAppraisalFeeTiers = [
  { maximumMarketValue: 200000, netFee: 1750 },
  { maximumMarketValue: 600000, netFee: 3400 },
  { maximumMarketValue: 1000000, netFee: 4600 },
  { maximumMarketValue: 2000000, netFee: 5400 },
];

const flatFees = {
  kurzgutachten: 998,
  restnutzungsdauer: 1290,
};

const serviceCopy = {
  vollgutachten: "Grundhonorar nach Marktwertstufe, netto zzgl. gesetzlicher MwSt.",
  kurzgutachten: "Festes Pauschalhonorar für das Kurzgutachten, netto zzgl. gesetzlicher MwSt.",
  restnutzungsdauer:
    "Pauschale ab 1.290 EUR netto zzgl. Auslagenersatz pro Einheit und gesetzlicher MwSt.",
};

const complexityFactor = {
  standard: 1,
  medium: 1.35,
  high: 1.5,
};

const elements = {
  calculator: document.querySelector(".calculator"),
  service: document.querySelector("#service"),
  marketValue: document.querySelector("#market-value"),
  complexity: document.querySelector("#complexity"),
  feeNet: document.querySelector("#fee-net"),
  feeTax: document.querySelector("#fee-tax"),
  feeGross: document.querySelector("#fee-gross"),
  feeNote: document.querySelector("#fee-note"),
  serviceCards: document.querySelectorAll("[data-service-card]"),
  serviceButtons: document.querySelectorAll("[data-pick-service]"),
};

function formatEuro(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function calculateBaseFee(service, marketValue) {
  if (service === "vollgutachten") {
    const tier = fullAppraisalFeeTiers.find(({ maximumMarketValue }) => (
      marketValue <= maximumMarketValue
    ));

    return tier ? tier.netFee : null;
  }

  return flatFees[service];
}

function calculateTax(net) {
  return Math.round(net * 100 * VAT_RATE) / 100;
}

function calculateFee() {
  const service = elements.service.value;
  const marketValue = Math.max(0, Number(elements.marketValue.value) || 0);
  const baseFee = calculateBaseFee(service, marketValue);

  if (baseFee === null) {
    return {
      service,
      net: null,
      tax: null,
      gross: null,
      note:
        "Über 2 Mio. EUR oder bei mehreren Immobilien wird ein schriftliches Pauschalangebot erstellt.",
    };
  }

  const factor = service === "vollgutachten"
    ? complexityFactor[elements.complexity.value] ?? 1
    : 1;
  const net = service === "vollgutachten" ? baseFee * factor : baseFee;
  const tax = calculateTax(net);
  const gross = Math.round((net + tax) * 100) / 100;
  const note =
    service === "vollgutachten" && factor > 1
      ? `Grundhonorar ${formatEuro(baseFee)} netto mit ausgewähltem Zuschlagsfaktor.`
      : serviceCopy[service];

  return {
    service,
    net,
    tax,
    gross,
    note,
  };
}

function renderServiceState(service) {
  elements.service.value = service;

  const isFullAppraisal = service === "vollgutachten";
  elements.marketValue.disabled = !isFullAppraisal;
  elements.complexity.disabled = !isFullAppraisal;

  elements.serviceCards.forEach((card) => {
    card.classList.toggle("is-active", card.dataset.serviceCard === service);
  });
}

function renderFee() {
  const fee = calculateFee();

  if (fee.net === null) {
    elements.feeNet.textContent = "Pauschalangebot";
    elements.feeTax.textContent = "nach Angebot";
    elements.feeGross.textContent = "nach Angebot";
  } else {
    const feePrefix = fee.service === "restnutzungsdauer" ? "ab " : "";

    elements.feeNet.textContent = `${feePrefix}${formatEuro(fee.net)} netto`;
    elements.feeTax.textContent = `${feePrefix}${formatEuro(fee.tax)}`;
    elements.feeGross.textContent = `${feePrefix}${formatEuro(fee.gross)}`;
  }

  elements.feeNote.textContent = fee.note;
}

function syncMarketValue() {
  const valueStr = elements.marketValue.value;
  if (valueStr === "") {
    renderFee();
    return;
  }
  const value = Number(valueStr) || 0;
  const clamped = Math.min(Math.max(value, 0), 2200000);

  if (clamped !== value) {
    elements.marketValue.value = clamped;
  }

  renderFee();
}

elements.calculator.addEventListener("submit", (e) => e.preventDefault());

elements.service.addEventListener("change", () => {
  renderServiceState(elements.service.value);
  renderFee();
});

elements.marketValue.addEventListener("input", syncMarketValue);
elements.complexity.addEventListener("change", renderFee);

elements.serviceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    renderServiceState(button.dataset.pickService);
    renderFee();
    document.querySelector("#honorar").scrollIntoView({ behavior: "smooth" });
  });
});

renderServiceState(elements.service.value);
renderFee();

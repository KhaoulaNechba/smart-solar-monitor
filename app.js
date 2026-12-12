
// ==========================================
// SMART SOLAR MONITOR
// Configuration ThingSpeak
// ==========================================

const CHANNEL_ID = 3605647;

const API_URL =
    `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json?results=60`;

const REFRESH_INTERVAL = 20000;

const STALE_DELAY = 60000;

let loading = false;

const gauges = {};
const charts = {};


// ==========================================
// Configuration des capteurs
// ==========================================

const sensors = [
    {
        id: "temperature",
        field: "field1",
        label: "Température",
        unit: "°C",
        max: 80,
        color: "#fb923c"
    },
    {
        id: "irradiance",
        field: "field2",
        label: "Irradiance",
        unit: "W/m²",
        max: 1200,
        color: "#facc15"
    },
    {
        id: "voltage",
        field: "field3",
        label: "Tension",
        unit: "V",
        max: 60,
        color: "#60a5fa"
    },
    {
        id: "current",
        field: "field4",
        label: "Courant",
        unit: "A",
        max: 20,
        color: "#c084fc"
    },
    {
        id: "power",
        field: "field5",
        label: "Puissance",
        unit: "W",
        max: 1200,
        color: "#22d3ee"
    },
    {
        id: "battery",
        field: "field6",
        label: "Batterie",
        unit: "%",
        max: 100,
        color: "#4ade80"
    }
];


// ==========================================
// Conversion sécurisée des valeurs
// ==========================================

function toNumber(value) {

    if (value === null ||
        value === undefined ||
        String(value).trim() === "") {

        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
}


// ==========================================
// Création des jauges
// ==========================================

function createGauge(sensor) {

    const canvas = document.getElementById(
        sensor.id + "Gauge"
    );

    gauges[sensor.id] = new Chart(canvas, {

        type: "doughnut",

        data: {
            datasets: [{
                data: [0, sensor.max],

                backgroundColor: [
                    sensor.color,
                    "#334155"
                ],

                borderWidth: 0,
                borderRadius: 6
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            rotation: -90,
            circumference: 180,
            cutout: "78%",

            animation: {
                duration: 700
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {
                    enabled: false
                }
            }
        }
    });
}


// ==========================================
// Mise à jour des jauges
// ==========================================

function updateGauge(sensor, value) {

    const gauge = gauges[sensor.id];

    const safeValue = value === null
        ? 0
        : Math.max(0, Math.min(value, sensor.max));

    gauge.data.datasets[0].data = [
        safeValue,
        sensor.max - safeValue
    ];

    gauge.update();
}


// ==========================================
// Création des graphiques historiques
// ==========================================

function createChart(sensor) {

    const canvas = document.getElementById(
        sensor.id + "Chart"
    );

    charts[sensor.id] = new Chart(canvas, {

        type: "line",

        data: {

            labels: [],

            datasets: [{
                label: sensor.label + " (" + sensor.unit + ")",

                data: [],

                borderColor: sensor.color,

                backgroundColor: sensor.color + "20",

                borderWidth: 2,

                fill: true,

                tension: 0.35,

                pointRadius: 2,

                pointHoverRadius: 5,

                spanGaps: false
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            interaction: {
                mode: "index",
                intersect: false
            },

            plugins: {

                legend: {

                    labels: {
                        color: "#cbd5e1"
                    }
                }
            },

            scales: {

                x: {

                    ticks: {
                        color: "#94a3b8",
                        maxTicksLimit: 8
                    },

                    grid: {
                        color: "#334155"
                    }
                },

                y: {

                    suggestedMin: 0,

                    ticks: {
                        color: "#94a3b8"
                    },

                    grid: {
                        color: "#334155"
                    },

                    title: {
                        display: true,
                        text: sensor.unit,
                        color: "#94a3b8"
                    }
                }
            }
        }
    });
}


// ==========================================
// Mise à jour des graphiques
// ==========================================

function updateCharts(feeds) {

    const labels = feeds.map(feed => {

        return new Date(feed.created_at)
            .toLocaleString("fr-FR", {

                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });
    });

    sensors.forEach(sensor => {

        const chart = charts[sensor.id];

        chart.data.labels = labels;

        chart.data.datasets[0].data = feeds.map(
            feed => toNumber(feed[sensor.field])
        );

        chart.update("none");
    });
}


// ==========================================
// Modification de l'état d'un capteur
// ==========================================

function setSensorStatus(id, message, type) {

    const element = document.getElementById(
        id + "-status"
    );

    element.textContent = message;

    element.className = "metric-status " + type;
}


// ==========================================
// Affichage des alertes
// ==========================================

function addAlert(message, type) {

    const container = document.getElementById(
        "alerts-container"
    );

    const alert = document.createElement("div");

    alert.className = "alert alert-" + type;

    alert.textContent = message;

    container.appendChild(alert);
}


// ==========================================
// Détection des anomalies
// ==========================================

function checkAlerts(data) {

    const container = document.getElementById(
        "alerts-container"
    );

    container.innerHTML = "";

    let critical = 0;
    let warnings = 0;

    sensors.forEach(sensor => {

        if (data[sensor.id] === null) {

            setSensorStatus(
                sensor.id,
                "Donnée absente",
                "warning"
            );

            warnings++;

            addAlert(
                sensor.label + " : donnée indisponible.",
                "warning"
            );

        } else {

            setSensorStatus(
                sensor.id,
                "Normal",
                "normal"
            );
        }
    });


    // Température

    if (data.temperature !== null) {

        if (data.temperature > 65) {

            critical++;

            setSensorStatus(
                "temperature",
                "Surchauffe",
                "danger"
            );

            addAlert(
                "Surchauffe : température de " +
                data.temperature.toFixed(1) +
                " °C, supérieure à 65 °C.",
                "danger"
            );

        } else if (data.temperature >= 55) {

            warnings++;

            setSensorStatus(
                "temperature",
                "Élevée",
                "warning"
            );

            addAlert(
                "Attention : température élevée.",
                "warning"
            );
        }
    }


    // Irradiance

    if (data.irradiance !== null &&
        data.irradiance < 200) {

        warnings++;

        setSensorStatus(
            "irradiance",
            "Faible",
            "warning"
        );

        addAlert(
            "Irradiance faible : production solaire limitée.",
            "warning"
        );
    }


    // Tension

    if (data.voltage !== null) {

        if (data.voltage < 20) {

            critical++;

            setSensorStatus(
                "voltage",
                "Sous-tension",
                "danger"
            );

            addAlert(
                "Sous-tension : tension inférieure à 20 V.",
                "danger"
            );

        } else if (data.voltage < 25) {

            warnings++;

            setSensorStatus(
                "voltage",
                "Tension faible",
                "warning"
            );

            addAlert(
                "Attention : tension proche du seuil critique.",
                "warning"
            );
        }
    }


    // Courant

    if (data.current !== null &&
        data.current < 2) {

        warnings++;

        setSensorStatus(
            "current",
            "Faible",
            "warning"
        );

        addAlert(
            "Courant de production faible.",
            "warning"
        );
    }


    // Puissance

    if (data.power !== null &&
        data.power < 100) {

        warnings++;

        setSensorStatus(
            "power",
            "Production faible",
            "warning"
        );

        addAlert(
            "La puissance produite est inférieure à 100 W.",
            "warning"
        );
    }


    // Batterie

    if (data.battery !== null) {

        if (data.battery < 20) {

            critical++;

            setSensorStatus(
                "battery",
                "Batterie critique",
                "danger"
            );

            addAlert(
                "Batterie critique : charge inférieure à 20 %.",
                "danger"
            );

        } else if (data.battery < 40) {

            warnings++;

            setSensorStatus(
                "battery",
                "Charge faible",
                "warning"
            );

            addAlert(
                "Attention : niveau de batterie faible.",
                "warning"
            );
        }
    }


    // État général

    const systemStatus = document.getElementById(
        "system-status"
    );

    if (critical > 0) {

        systemStatus.textContent =
            critical + " alerte(s) critique(s)";

        systemStatus.className = "danger";

    } else if (warnings > 0) {

        systemStatus.textContent =
            warnings + " avertissement(s)";

        systemStatus.className = "warning";

    } else {

        systemStatus.textContent = "Fonctionnement normal";

        systemStatus.className = "normal";

        addAlert(
            "Toutes les mesures sont dans les seuils définis.",
            "success"
        );
    }
}


// ==========================================
// Mise à jour de la connexion
// ==========================================

function setConnection(message, type) {

    const status = document.getElementById(
        "connection-status"
    );

    status.textContent = message;

    status.className = type;
}


// ==========================================
// Récupération des données ThingSpeak
// ==========================================

async function fetchData() {

    if (loading) {
        return;
    }

    loading = true;

    const refreshButton = document.getElementById(
        "refresh-btn"
    );

    refreshButton.disabled = true;

    refreshButton.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Actualisation...';

    try {

        const response = await fetch(API_URL, {
            cache: "no-store",
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {

            throw new Error(
                "Erreur HTTP : " + response.status
            );
        }

        const result = await response.json();

        if (!Array.isArray(result.feeds) ||
            result.feeds.length === 0) {

            throw new Error(
                "Aucune mesure disponible"
            );
        }

        const feeds = result.feeds;

        const latest = feeds[feeds.length - 1];

        const data = {};


        // Afficher les six mesures

        sensors.forEach(sensor => {

            const value = toNumber(
                latest[sensor.field]
            );

            data[sensor.id] = value;

            document.getElementById(
                sensor.id
            ).textContent = value === null
                ? "--"
                : value.toFixed(2);

            updateGauge(sensor, value);
        });


        // Compteur d'itérations

        document.getElementById(
            "iteration"
        ).textContent = latest.field7 ?? "--";


        // Dernière mesure enregistrée

        const lastDate = new Date(
            latest.created_at
        );

        document.getElementById(
            "last-update"
        ).textContent =
            "Dernière mesure : " +
            lastDate.toLocaleString("fr-FR");


        // Mise à jour des graphiques et alertes

        updateCharts(feeds);

        checkAlerts(data);


        // Vérifier si les données sont récentes

        const age = Date.now() - lastDate.getTime();

        if (age > STALE_DELAY) {

            setConnection(
                "● Données anciennes",
                "warning"
            );

            const systemStatus = document.getElementById(
                "system-status"
            );

            systemStatus.textContent =
                "Dernier état : " + systemStatus.textContent;

            addAlert(
                "Aucune nouvelle mesure depuis plus d'une minute. " +
                "Vérifiez que la simulation Wokwi est active. " +
                "Les valeurs affichées sont historiques.",
                "warning"
            );

        } else {

            setConnection(
                "● En ligne",
                "normal"
            );
        }

        console.log("Données ThingSpeak :", data);

    } catch (error) {

        console.error(
            "Erreur ThingSpeak :", error
        );

        setConnection(
            "● Connexion indisponible",
            "danger"
        );

        const systemStatus = document.getElementById(
            "system-status"
        );

        systemStatus.textContent =
            "État actuel inconnu";

        systemStatus.className = "warning";

        document.getElementById(
            "alerts-container"
        ).innerHTML = "";

        addAlert(
            "Impossible de récupérer les nouvelles données. " +
            "Les éventuelles valeurs affichées sont anciennes.",
            "danger"
        );

    } finally {

        loading = false;

        refreshButton.disabled = false;

        refreshButton.innerHTML =
            '<i class="fa-solid fa-rotate"></i> Actualiser';
    }
}


// ==========================================
// Initialisation du dashboard
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    if (typeof Chart === "undefined") {

        setConnection(
            "Chart.js indisponible",
            "danger"
        );

        addAlert(
            "Impossible de charger Chart.js. " +
            "Vérifiez votre connexion Internet.",
            "danger"
        );

        return;
    }

    sensors.forEach(sensor => {

        createGauge(sensor);

        createChart(sensor);
    });


    // Actualisation manuelle

    document.getElementById(
        "refresh-btn"
    ).addEventListener("click", fetchData);


    // Première récupération

    fetchData();


    // Actualisation automatique

    setInterval(fetchData, REFRESH_INTERVAL);
});

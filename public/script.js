class PhotosynthesisSimulator {
    constructor() {
        this.plantType = 'C3';
        this.lightIntensity = 50;
        this.smoothedLight = 50;
        this.co2Concentration = 0.04;
        this.temperature = 25;
        this.photorespInhibition = 0;
        this.dayNightCycle = false;
        this.cycleSpeed = 1;
        this.cycleTime = 0.25;
        this.isDayTime = true;
        
        this.oxygenRate = 0;
        this.co2Rate = 0;
        this.photorespLoss = 0;
        this.carbAccumulation = 0;
        this.biomass = 0;
        this.maxBiomass = 10000;
        this.experimentTime = 0;
        this.isRunning = false;
        this.animationId = null;
        
        this.chart = null;
        this.growthChart = null;
        this.compareChart = null;
        this.chartData = { labels: [], oxygen: [], carbohydrate: [], biomass: [] };
        this.growthData = { labels: [], biomass: [], growthRate: [] };
        this.compareData = { C3: [], C4: [], CAM: [] };
        
        this.oxygenParticles = [];
        this.lightRays = [];
        this.co2Particles = [];
        this.stars = [];
        
        this.plantConfigs = {
            C3: {
                name: 'C3植物',
                desc: '典型温带植物：小麦、水稻、大豆',
                efficiency: 1.0,
                photorespBase: 0.25,
                co2Compensation: 0.005,
                lightSaturation: 70,
                tempOptimal: 25,
                color: '#4caf50'
            },
            C4: {
                name: 'C4植物',
                desc: '热带/亚热带植物：玉米、甘蔗、高粱',
                efficiency: 1.3,
                photorespBase: 0.05,
                co2Compensation: 0.002,
                lightSaturation: 90,
                tempOptimal: 35,
                color: '#ff9800'
            },
            CAM: {
                name: 'CAM植物',
                desc: '干旱地区植物：仙人掌、菠萝、景天',
                efficiency: 0.7,
                photorespBase: 0.02,
                co2Compensation: 0.001,
                lightSaturation: 60,
                tempOptimal: 30,
                color: '#9c27b0',
                nocturnal: true
            }
        };
        
        this.initElements();
        this.initEventListeners();
        this.initCharts();
        this.initCanvas();
        this.loadParameters();
    }

    initElements() {
        this.canvas = document.getElementById('simulationCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.plantBtns = document.querySelectorAll('.plant-btn');
        this.plantDesc = document.getElementById('plantDesc');
        this.lightSlider = document.getElementById('lightIntensity');
        this.co2Slider = document.getElementById('co2Concentration');
        this.tempSlider = document.getElementById('temperature');
        this.photorespSlider = document.getElementById('photorespInhibition');
        this.dayNightToggle = document.getElementById('dayNightCycle');
        this.cycleSpeedSlider = document.getElementById('cycleSpeed');
        this.cycleControls = document.getElementById('cycleControls');
        
        this.lightValue = document.getElementById('lightValue');
        this.co2Value = document.getElementById('co2Value');
        this.tempValue = document.getElementById('tempValue');
        this.photorespValue = document.getElementById('photorespValue');
        this.cycleSpeedValue = document.getElementById('cycleSpeedValue');
        
        this.plantTypeEl = document.getElementById('plantType');
        this.timeOfDayEl = document.getElementById('timeOfDay');
        this.oxygenRateEl = document.getElementById('oxygenRate');
        this.co2RateEl = document.getElementById('co2Rate');
        this.photorespLossEl = document.getElementById('photorespLoss');
        this.carbAccumEl = document.getElementById('carbAccum');
        this.biomassEl = document.getElementById('biomass');
        this.experimentTimeEl = document.getElementById('experimentTime');
        
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
    }

    initEventListeners() {
        this.plantBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.plantBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.plantType = btn.dataset.type;
                this.plantDesc.textContent = this.plantConfigs[this.plantType].desc;
                this.plantTypeEl.textContent = this.plantType;
                this.saveParameters();
            });
        });

        this.lightSlider.addEventListener('input', (e) => {
            this.lightIntensity = parseInt(e.target.value);
            this.lightValue.textContent = this.lightIntensity + '%';
            this.saveParameters();
        });

        this.co2Slider.addEventListener('input', (e) => {
            this.co2Concentration = parseFloat(e.target.value);
            this.co2Value.textContent = this.co2Concentration.toFixed(2) + '%';
            this.saveParameters();
        });

        this.tempSlider.addEventListener('input', (e) => {
            this.temperature = parseInt(e.target.value);
            this.tempValue.textContent = this.temperature + '°C';
            this.saveParameters();
        });

        this.photorespSlider.addEventListener('input', (e) => {
            this.photorespInhibition = parseInt(e.target.value);
            this.photorespValue.textContent = this.photorespInhibition + '%';
            this.saveParameters();
        });

        this.dayNightToggle.addEventListener('change', (e) => {
            this.dayNightCycle = e.target.checked;
            this.cycleControls.style.display = this.dayNightCycle ? 'block' : 'none';
            this.saveParameters();
        });

        this.cycleSpeedSlider.addEventListener('input', (e) => {
            this.cycleSpeed = parseFloat(e.target.value);
            this.cycleSpeedValue.textContent = this.cycleSpeed + 'x';
            this.saveParameters();
        });

        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
    }

    initCharts() {
        const ctx1 = document.getElementById('dataChart').getContext('2d');
        this.chart = new Chart(ctx1, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'O₂产生速率 (μmol/s)',
                        data: [],
                        borderColor: '#4caf50',
                        backgroundColor: 'rgba(76, 175, 80, 0.1)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0
                    },
                    {
                        label: 'CO₂吸收速率 (μmol/s)',
                        data: [],
                        borderColor: '#2196f3',
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                scales: {
                    x: { title: { display: true, text: '时间 (秒)' } },
                    y: { beginAtZero: true }
                }
            }
        });

        const ctx2 = document.getElementById('growthChart').getContext('2d');
        this.growthChart = new Chart(ctx2, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: '生物量 (mg)',
                        data: [],
                        borderColor: '#ff9800',
                        backgroundColor: 'rgba(255, 152, 0, 0.2)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0
                    },
                    {
                        label: '生长速率 (mg/s)',
                        data: [],
                        borderColor: '#f44336',
                        backgroundColor: 'rgba(244, 67, 54, 0.1)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                scales: {
                    x: { title: { display: true, text: '时间 (秒)' } },
                    y: { beginAtZero: true, position: 'left' },
                    y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false } }
                }
            }
        });

        const ctx3 = document.getElementById('compareChart').getContext('2d');
        this.compareChart = new Chart(ctx3, {
            type: 'bar',
            data: {
                labels: ['C3植物', 'C4植物', 'CAM植物'],
                datasets: [{
                    label: '净光合速率 (μmol/s)',
                    data: [0, 0, 0],
                    backgroundColor: [
                        'rgba(76, 175, 80, 0.7)',
                        'rgba(255, 152, 0, 0.7)',
                        'rgba(156, 39, 176, 0.7)'
                    ],
                    borderColor: ['#4caf50', '#ff9800', '#9c27b0'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 300 },
                scales: {
                    y: { beginAtZero: true, title: { display: true, text: '速率 (μmol/s)' } }
                }
            }
        });
    }

    initCanvas() {
        for (let i = 0; i < 8; i++) {
            this.lightRays.push({ x: 100 + i * 40, y: 0, length: 100, opacity: 0.3 });
        }
        for (let i = 0; i < 15; i++) {
            this.co2Particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * 200,
                vx: (Math.random() - 0.5) * 0.5,
                vy: Math.random() * 0.5 + 0.2,
                size: Math.random() * 6 + 3
            });
        }
        for (let i = 0; i < 30; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * 150,
                size: Math.random() * 2 + 1,
                twinkle: Math.random() * Math.PI * 2
            });
        }
    }

    calculatePhotosynthesis() {
        const config = this.plantConfigs[this.plantType];
        let effectiveLight = this.smoothedLight ?? this.lightIntensity;
        
        if (this.dayNightCycle) {
            const cyclePhase = (this.cycleTime % 1) * Math.PI * 2;
            effectiveLight = this.lightIntensity * (0.5 + 0.5 * Math.sin(cyclePhase - Math.PI / 2));
            this.isDayTime = effectiveLight > this.lightIntensity * 0.1;
            effectiveLight = Math.max(0, effectiveLight);
        }

        if (config.nocturnal && this.dayNightCycle) {
            if (this.isDayTime) {
                effectiveLight *= 0.1;
            } else {
                effectiveLight = this.lightIntensity * 0.8;
            }
        }

        const lightFactor = Math.min(effectiveLight / config.lightSaturation, 1.0);
        
        const co2Factor = Math.max(0, Math.min((this.co2Concentration - config.co2Compensation) / 0.15, 1));
        
        const tempDiff = Math.abs(this.temperature - config.tempOptimal);
        let tempFactor;
        if (this.temperature < -10 || this.temperature > 65) {
            tempFactor = 0;
        } else {
            tempFactor = Math.max(0, Math.exp(-Math.pow(tempDiff / 18, 2)));
        }
        
        let baseRate = 50 * config.efficiency * lightFactor * co2Factor * tempFactor;
        
        const photorespRate = config.photorespBase * (1 - this.photorespInhibition / 100);
        let tempPhotoresp;
        if (this.temperature < 0) {
            tempPhotoresp = 0.5;
        } else if (this.temperature > 50) {
            tempPhotoresp = 2.5;
        } else {
            tempPhotoresp = 1 + (this.temperature - 25) / 20;
        }
        const actualPhotoresp = photorespRate * Math.max(0.5, Math.min(tempPhotoresp, 2.5));
        this.photorespLoss = Math.min(actualPhotoresp * 100, 50);
        
        const netRate = baseRate * Math.max(0, 1 - actualPhotoresp);
        this.oxygenRate = Math.max(0, netRate);
        this.co2Rate = Math.max(0, netRate * 0.7);
        
        return this.oxygenRate;
    }

    calculateCompareRates() {
        const currentPlant = this.plantType;
        const results = {};
        
        ['C3', 'C4', 'CAM'].forEach(type => {
            this.plantType = type;
            results[type] = this.calculatePhotosynthesis();
        });
        
        this.plantType = currentPlant;
        return results;
    }

    updateParticles() {
        this.lightRays.forEach(ray => {
            ray.opacity = 0.1 + (this.lightIntensity / 100) * 0.7;
            if (this.dayNightCycle) {
                ray.opacity *= this.isDayTime ? 1 : 0.1;
            }
        });

        this.co2Particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            if (particle.y > 250) {
                particle.y = 0;
                particle.x = Math.random() * this.canvas.width;
            }
            if (particle.x < 0 || particle.x > this.canvas.width) {
                particle.vx *= -1;
            }
        });

        if (this.isRunning && this.oxygenRate > 0) {
            if (Math.random() < this.oxygenRate / 150) {
                this.oxygenParticles.push({
                    x: 200 + Math.random() * 100,
                    y: 300,
                    vx: (Math.random() - 0.5) * 1.5,
                    vy: -Math.random() * 1.5 - 0.8,
                    size: Math.random() * 5 + 2.5,
                    opacity: 1
                });
            }
        }

        this.oxygenParticles = this.oxygenParticles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.opacity -= 0.008;
            return p.opacity > 0 && p.y > 0;
        });

        this.stars.forEach(star => {
            star.twinkle += 0.05;
        });
    }

    draw() {
        this.drawSky();
        this.drawStars();
        this.drawLightRays();
        this.drawCO2Particles();
        this.drawLeaf();
        this.drawChloroplast();
        this.drawOxygenParticles();
        this.drawGlucose();
    }

    drawSky() {
        let skyGradient;
        if (this.dayNightCycle) {
            if (this.isDayTime) {
                skyGradient = this.ctx.createLinearGradient(0, 0, 0, 200);
                skyGradient.addColorStop(0, '#87ceeb');
                skyGradient.addColorStop(1, '#98fb98');
            } else {
                skyGradient = this.ctx.createLinearGradient(0, 0, 0, 200);
                skyGradient.addColorStop(0, '#1a237e');
                skyGradient.addColorStop(1, '#3f51b5');
            }
        } else {
            skyGradient = this.ctx.createLinearGradient(0, 0, 0, 200);
            skyGradient.addColorStop(0, `rgb(${135 + this.lightIntensity}, ${206 + this.lightIntensity * 0.5}, 235)`);
            skyGradient.addColorStop(1, `rgb(${152 + this.lightIntensity * 0.3}, 251, ${152 + this.lightIntensity * 0.3})`);
        }
        this.ctx.fillStyle = skyGradient;
        this.ctx.fillRect(0, 0, this.canvas.width, 200);
    }

    drawStars() {
        if (this.dayNightCycle && !this.isDayTime) {
            this.stars.forEach(star => {
                const brightness = 0.5 + 0.5 * Math.sin(star.twinkle);
                this.ctx.fillStyle = `rgba(255, 255, 255, ${brightness})`;
                this.ctx.beginPath();
                this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                this.ctx.fill();
            });
            
            this.ctx.fillStyle = '#fff9c4';
            this.ctx.beginPath();
            this.ctx.arc(430, 50, 25, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawLightRays() {
        if (!this.dayNightCycle || this.isDayTime) {
            this.lightRays.forEach(ray => {
                this.ctx.save();
                this.ctx.strokeStyle = `rgba(255, 255, 0, ${ray.opacity * 0.5})`;
                this.ctx.lineWidth = 2;
                this.ctx.beginPath();
                this.ctx.moveTo(ray.x, ray.y);
                this.ctx.lineTo(ray.x + 15, ray.length + 150);
                this.ctx.stroke();
                this.ctx.restore();
            });
        }
    }

    drawCO2Particles() {
        this.co2Particles.forEach(particle => {
            this.ctx.save();
            const alpha = this.dayNightCycle && !this.isDayTime ? 0.3 : 0.6;
            this.ctx.fillStyle = `rgba(100, 100, 150, ${alpha})`;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.fillStyle = '#666';
            this.ctx.font = '7px Arial';
            this.ctx.fillText('CO₂', particle.x - 8, particle.y + 2);
            this.ctx.restore();
        });
    }

    drawLeaf() {
        const config = this.plantConfigs[this.plantType];
        this.ctx.save();
        const leafGradient = this.ctx.createRadialGradient(250, 320, 0, 250, 320, 150);
        const greenIntensity = Math.floor(100 + this.oxygenRate * 1.5);
        leafGradient.addColorStop(0, config.color);
        leafGradient.addColorStop(1, `rgb(${30}, ${80}, ${30})`);
        this.ctx.fillStyle = leafGradient;

        this.ctx.beginPath();
        this.ctx.ellipse(250, 320, 180, 80, 0, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.strokeStyle = '#1b5e20';
        this.ctx.lineWidth = 2.5;
        this.ctx.beginPath();
        this.ctx.moveTo(70, 320);
        this.ctx.lineTo(430, 320);
        this.ctx.stroke();

        for (let i = 0; i < 5; i++) {
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(250, 320);
            this.ctx.lineTo(120 + i * 60, 265 + (i % 2) * 110);
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    drawChloroplast() {
        const config = this.plantConfigs[this.plantType];
        this.ctx.save();
        for (let i = 0; i < 6; i++) {
            const x = 180 + (i % 3) * 50;
            const y = 290 + Math.floor(i / 3) * 50;
            
            const chloroGradient = this.ctx.createRadialGradient(x, y, 0, x, y, 18);
            chloroGradient.addColorStop(0, config.color);
            chloroGradient.addColorStop(1, '#33691e');
            this.ctx.fillStyle = chloroGradient;
            
            this.ctx.beginPath();
            this.ctx.ellipse(x, y, 16, 10, Math.PI / 4, 0, Math.PI * 2);
            this.ctx.fill();

            if (this.isRunning && this.oxygenRate > 0) {
                this.ctx.strokeStyle = `rgba(200, 255, 200, ${0.2 + Math.random() * 0.3})`;
                this.ctx.lineWidth = 1;
                for (let j = 0; j < 3; j++) {
                    this.ctx.beginPath();
                    this.ctx.ellipse(x, y, 10 + j * 2, 6.5 + j * 1.5, Math.PI / 4, 0, Math.PI * 2);
                    this.ctx.stroke();
                }
            }
        }
        this.ctx.restore();
    }

    drawOxygenParticles() {
        this.oxygenParticles.forEach(particle => {
            this.ctx.save();
            this.ctx.fillStyle = `rgba(200, 230, 255, ${particle.opacity})`;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.fillStyle = `rgba(100, 150, 200, ${particle.opacity})`;
            this.ctx.font = '6px Arial';
            this.ctx.fillText('O₂', particle.x - 6, particle.y + 2);
            this.ctx.restore();
        });
    }

    drawGlucose() {
        if (this.carbAccumulation > 0) {
            this.ctx.save();
            const glucoseCount = Math.min(Math.floor(this.carbAccumulation / 8), 15);
            for (let i = 0; i < glucoseCount; i++) {
                const x = 390 + (i % 4) * 18;
                const y = 340 + Math.floor(i / 4) * 18;
                
                this.ctx.fillStyle = '#ffcc80';
                this.ctx.beginPath();
                for (let j = 0; j < 6; j++) {
                    const angle = (j / 6) * Math.PI * 2;
                    const px = x + Math.cos(angle) * 6;
                    const py = y + Math.sin(angle) * 4.5;
                    if (j === 0) {
                        this.ctx.moveTo(px, py);
                    } else {
                        this.ctx.lineTo(px, py);
                    }
                }
                this.ctx.closePath();
                this.ctx.fill();
            }
            this.ctx.restore();
        }
    }

    update() {
        if (!this.isRunning) return;

        this.experimentTime += 0.1;
        if (this.dayNightCycle) {
            this.cycleTime += 0.001 * this.cycleSpeed;
        }
        
        const rate = this.calculatePhotosynthesis();
        this.carbAccumulation += rate * 0.0008;
        this.biomass = this.carbAccumulation * 0.9 + Math.pow(this.experimentTime / 100, 1.5) * 0.5;
        this.updateParticles();

        this.oxygenRateEl.textContent = rate.toFixed(2);
        this.co2RateEl.textContent = this.co2Rate.toFixed(2);
        this.photorespLossEl.textContent = this.photorespLoss.toFixed(1);
        this.carbAccumEl.textContent = this.carbAccumulation.toFixed(2);
        this.biomassEl.textContent = this.biomass.toFixed(2);
        this.experimentTimeEl.textContent = Math.floor(this.experimentTime);
        this.timeOfDayEl.textContent = this.dayNightCycle ? (this.isDayTime ? '☀️ 白天' : '🌙 夜晚') : '☀️ 白天';

        if (Math.floor(this.experimentTime) > this.chartData.labels.length) {
            const time = Math.floor(this.experimentTime);
            this.chartData.labels.push(time);
            this.chartData.oxygen.push(rate);
            this.chartData.carbohydrate.push(this.co2Rate);

            if (this.chartData.labels.length > 50) {
                this.chartData.labels.shift();
                this.chartData.oxygen.shift();
                this.chartData.carbohydrate.shift();
            }

            this.chart.data.labels = this.chartData.labels;
            this.chart.data.datasets[0].data = this.chartData.oxygen;
            this.chart.data.datasets[1].data = this.chartData.carbohydrate;
            this.chart.update();

            if (time % 5 === 0) {
                this.growthData.labels.push(time);
                this.growthData.biomass.push(this.biomass);
                const growthRate = this.growthData.biomass.length > 1 ? 
                    (this.biomass - this.growthData.biomass[this.growthData.biomass.length - 2]) / 5 : 0;
                this.growthData.growthRate.push(growthRate);

                if (this.growthData.labels.length > 40) {
                    this.growthData.labels.shift();
                    this.growthData.biomass.shift();
                    this.growthData.growthRate.shift();
                }

                this.growthChart.data.labels = this.growthData.labels;
                this.growthChart.data.datasets[0].data = this.growthData.biomass;
                this.growthChart.data.datasets[1].data = this.growthData.growthRate;
                this.growthChart.update();

                const compareRates = this.calculateCompareRates();
                this.compareChart.data.datasets[0].data = [compareRates.C3, compareRates.C4, compareRates.CAM];
                this.compareChart.update();
            }

            this.saveRecord(rate, this.carbAccumulation, this.biomass);
        }

        this.draw();
        this.animationId = requestAnimationFrame(() => this.update());
    }

    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.update();
        }
    }

    pause() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }

    reset() {
        this.pause();
        this.experimentTime = 0;
        this.cycleTime = 0.25;
        this.carbAccumulation = 0;
        this.biomass = 0;
        this.oxygenRate = 0;
        this.oxygenParticles = [];
        this.chartData = { labels: [], oxygen: [], carbohydrate: [], biomass: [] };
        this.growthData = { labels: [], biomass: [], growthRate: [] };
        
        this.chart.data.labels = [];
        this.chart.data.datasets[0].data = [];
        this.chart.data.datasets[1].data = [];
        this.chart.update();
        
        this.growthChart.data.labels = [];
        this.growthChart.data.datasets[0].data = [];
        this.growthChart.data.datasets[1].data = [];
        this.growthChart.update();
        
        this.compareChart.data.datasets[0].data = [0, 0, 0];
        this.compareChart.update();
        
        this.oxygenRateEl.textContent = '0.00';
        this.co2RateEl.textContent = '0.00';
        this.photorespLossEl.textContent = '0.00';
        this.carbAccumEl.textContent = '0.00';
        this.biomassEl.textContent = '0.00';
        this.experimentTimeEl.textContent = '0';
        this.timeOfDayEl.textContent = '☀️ 白天';
        this.draw();
        this.resetRecords();
    }

    async loadParameters() {
        try {
            const response = await fetch('/api/parameters');
            const data = await response.json();
            if (data.plantType) {
                this.plantType = data.plantType;
                this.plantBtns.forEach(btn => {
                    btn.classList.toggle('active', btn.dataset.type === this.plantType);
                });
                this.plantDesc.textContent = this.plantConfigs[this.plantType].desc;
                this.plantTypeEl.textContent = this.plantType;
            }
            this.lightIntensity = data.lightIntensity ?? 50;
            this.co2Concentration = data.co2Concentration ?? 0.04;
            this.temperature = data.temperature ?? 25;
            this.photorespInhibition = data.photorespInhibition ?? 0;
            this.dayNightCycle = data.dayNightCycle ?? false;
            this.cycleSpeed = data.cycleSpeed ?? 1;
            
            this.lightSlider.value = this.lightIntensity;
            this.co2Slider.value = this.co2Concentration;
            this.tempSlider.value = this.temperature;
            this.photorespSlider.value = this.photorespInhibition;
            this.dayNightToggle.checked = this.dayNightCycle;
            this.cycleSpeedSlider.value = this.cycleSpeed;
            
            this.lightValue.textContent = this.lightIntensity + '%';
            this.co2Value.textContent = this.co2Concentration.toFixed(2) + '%';
            this.tempValue.textContent = this.temperature + '°C';
            this.photorespValue.textContent = this.photorespInhibition + '%';
            this.cycleSpeedValue.textContent = this.cycleSpeed + 'x';
            this.cycleControls.style.display = this.dayNightCycle ? 'block' : 'none';
        } catch (e) {
            console.log('无法加载参数');
        }
    }

    async saveParameters() {
        try {
            await fetch('/api/parameters', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    plantType: this.plantType,
                    lightIntensity: this.lightIntensity,
                    co2Concentration: this.co2Concentration,
                    temperature: this.temperature,
                    photorespInhibition: this.photorespInhibition,
                    dayNightCycle: this.dayNightCycle,
                    cycleSpeed: this.cycleSpeed
                })
            });
        } catch (e) {
            console.log('无法保存参数');
        }
    }

    async saveRecord(oxygen, carbohydrate, biomass) {
        try {
            await fetch('/api/records', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ oxygen, carbohydrate, biomass })
            });
        } catch (e) {
            console.log('无法保存记录');
        }
    }

    async resetRecords() {
        try {
            await fetch('/api/reset', { method: 'POST' });
        } catch (e) {
            console.log('无法重置记录');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const simulator = new PhotosynthesisSimulator();
    simulator.draw();
});

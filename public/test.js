class PhotosynthesisTestSuite {
    constructor() {
        this.simulator = new PhotosynthesisSimulator();
        this.testResults = [];
        this.totalTests = 0;
        this.passedTests = 0;
        this.failedTests = 0;
        
        this.lightChartData = { labels: [], C3: [], C4: [], CAM: [] };
        this.co2ChartData = { labels: [], C3: [], C4: [], CAM: [] };
        this.tempChartData = { labels: [], C3: [], C4: [], CAM: [] };
        this.plantChartData = { labels: ['光饱和', 'CO₂响应', '最适温度', '光呼吸'], datasets: [] };
        
        this.charts = {};
        
        this.initCharts();
        this.initEventListeners();
    }

    initCharts() {
        const chartOptions = {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false },
            plugins: {
                legend: { position: 'bottom' },
                tooltip: { mode: 'index' }
            },
            scales: {
                x: { title: { display: true } },
                y: { title: { display: true, text: '光合速率 (μmol/s)' } }
            }
        };

        this.charts.light = new Chart(document.getElementById('lightChart'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'C3植物', data: [], borderColor: '#4caf50', backgroundColor: 'rgba(76,175,80,0.1)', fill: true, tension: 0.4 },
                    { label: 'C4植物', data: [], borderColor: '#ff9800', backgroundColor: 'rgba(255,152,0,0.1)', fill: true, tension: 0.4 },
                    { label: 'CAM植物', data: [], borderColor: '#9c27b0', backgroundColor: 'rgba(156,39,176,0.1)', fill: true, tension: 0.4 }
                ]
            },
            options: { ...chartOptions, scales: { ...chartOptions.scales, x: { title: { display: true, text: '光照强度 (%)' } } } }
        });

        this.charts.co2 = new Chart(document.getElementById('co2Chart'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'C3植物', data: [], borderColor: '#4caf50', backgroundColor: 'rgba(76,175,80,0.1)', fill: true, tension: 0.4 },
                    { label: 'C4植物', data: [], borderColor: '#ff9800', backgroundColor: 'rgba(255,152,0,0.1)', fill: true, tension: 0.4 },
                    { label: 'CAM植物', data: [], borderColor: '#9c27b0', backgroundColor: 'rgba(156,39,176,0.1)', fill: true, tension: 0.4 }
                ]
            },
            options: { ...chartOptions, scales: { ...chartOptions.scales, x: { title: { display: true, text: 'CO₂浓度 (%)' } } } }
        });

        this.charts.temp = new Chart(document.getElementById('tempChart'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'C3植物', data: [], borderColor: '#4caf50', backgroundColor: 'rgba(76,175,80,0.1)', fill: true, tension: 0.4 },
                    { label: 'C4植物', data: [], borderColor: '#ff9800', backgroundColor: 'rgba(255,152,0,0.1)', fill: true, tension: 0.4 },
                    { label: 'CAM植物', data: [], borderColor: '#9c27b0', backgroundColor: 'rgba(156,39,176,0.1)', fill: true, tension: 0.4 }
                ]
            },
            options: { ...chartOptions, scales: { ...chartOptions.scales, x: { title: { display: true, text: '温度 (°C)' } } } }
        });

        this.charts.plant = new Chart(document.getElementById('plantChart'), {
            type: 'bar',
            data: {
                labels: ['光饱和点 (%)', 'CO₂补偿点 (%)', '最适温度 (°C)', '光呼吸率 (%)'],
                datasets: [
                    { label: 'C3植物', data: [], backgroundColor: 'rgba(76,175,80,0.7)', borderColor: '#4caf50', borderWidth: 2 },
                    { label: 'C4植物', data: [], backgroundColor: 'rgba(255,152,0,0.7)', borderColor: '#ff9800', borderWidth: 2 },
                    { label: 'CAM植物', data: [], backgroundColor: 'rgba(156,39,176,0.7)', borderColor: '#9c27b0', borderWidth: 2 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                scales: { y: { beginAtZero: true, title: { display: true, text: '数值' } } }
            }
        });
    }

    initEventListeners() {
        document.getElementById('runAllBtn').addEventListener('click', () => this.runAllTests());
        document.getElementById('runLightBtn').addEventListener('click', () => this.runLightSaturationTests());
        document.getElementById('runCO2Btn').addEventListener('click', () => this.runCO2CompensationTests());
        document.getElementById('runTempBtn').addEventListener('click', () => this.runTemperatureTests());
        document.getElementById('runPlantBtn').addEventListener('click', () => this.runPlantComparisonTests());
        document.getElementById('runPhotorespBtn').addEventListener('click', () => this.runPhotorespirationTests());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportReport());
    }

    getRate(plantType, light, co2, temp, photoresp = 0) {
        this.simulator.plantType = plantType;
        this.simulator.lightIntensity = light;
        this.simulator.co2Concentration = co2;
        this.simulator.temperature = temp;
        this.simulator.photorespInhibition = photoresp;
        this.simulator.dayNightCycle = false;
        return this.simulator.calculatePhotosynthesis();
    }

    assert(condition, testName, expected, actual) {
        this.totalTests++;
        const passed = condition();
        if (passed) {
            this.passedTests++;
        } else {
            this.failedTests++;
        }
        return {
            name: testName,
            passed,
            expected: typeof expected === 'function' ? expected() : expected,
            actual: typeof actual === 'function' ? actual() : actual,
            error: passed ? null : `期望: ${typeof expected === 'function' ? expected() : expected}, 实际: ${typeof actual === 'function' ? actual() : actual}`
        };
    }

    addTestSuite(title, icon, tests) {
        this.testResults.push({ title, icon, tests });
    }

    runLightSaturationTests() {
        const tests = [];
        const lightLevels = [0, 10, 25, 50, 70, 80, 90, 100];
        
        for (const plantType of ['C3', 'C4', 'CAM']) {
            const config = this.simulator.plantConfigs[plantType];
            const saturation = config.lightSaturation;
            
            const rates = lightLevels.map(light => this.getRate(plantType, light, 0.15, config.tempOptimal, 100));
            
            tests.push(this.assert(
                () => rates[lightLevels.indexOf(0)] === 0,
                `${plantType} - 0%光照时光合速率为0`,
                0,
                rates[lightLevels.indexOf(0)].toFixed(2)
            ));

            const saturationRate = rates[lightLevels.indexOf(saturation)];
            const maxRate = Math.max(...rates);
            tests.push(this.assert(
                () => Math.abs(saturationRate / maxRate - 1) < 0.05,
                `${plantType} - 在${saturation}%光照达到饱和`,
                `>${saturation}%达到95%速率`,
                `饱和速率: ${saturationRate.toFixed(2)}`
            ));

            const ratesAfterSaturation = rates.slice(lightLevels.indexOf(saturation));
            const maxVariation = Math.max(...ratesAfterSaturation) - Math.min(...ratesAfterSaturation);
            tests.push(this.assert(
                () => maxVariation / maxRate < 0.1,
                `${plantType} - 光饱和后速率稳定`,
                '变化<10%',
                `变化: ${(maxVariation/maxRate*100).toFixed(1)}%`
            ));

            const plantIndex = ['C3', 'C4', 'CAM'].indexOf(plantType);
            rates.forEach((rate, i) => {
                if (plantType === 'C3') {
                    this.lightChartData.labels.push(lightLevels[i]);
                }
                this.charts.light.data.datasets[plantIndex].data.push(rate);
            });
        }

        const c4Rate = this.getRate('C4', 100, 0.15, 35, 100);
        const c3Rate = this.getRate('C3', 100, 0.15, 25, 100);
        tests.push(this.assert(
            () => c4Rate > c3Rate * 1.15,
            '高光下C4效率高于C3',
            `C4 > C3 * 1.15`,
            `C4:${c4Rate.toFixed(2)}, C3:${c3Rate.toFixed(2)}`
        ));

        this.addTestSuite('光饱和点测试', '☀️', tests);
        this.charts.light.update();
        this.updateSummary();
        this.renderResults();
    }

    runCO2CompensationTests() {
        const tests = [];
        const co2Levels = [0.001, 0.002, 0.005, 0.01, 0.02, 0.04, 0.08, 0.12, 0.15, 0.2];
        
        for (const plantType of ['C3', 'C4', 'CAM']) {
            const config = this.simulator.plantConfigs[plantType];
            const compensation = config.co2Compensation;
            
            const rates = co2Levels.map(co2 => this.getRate(plantType, 100, co2, config.tempOptimal, 100));
            
            const compIndex = co2Levels.findIndex(c => c >= compensation);
            tests.push(this.assert(
                () => rates[compIndex] > 0 || rates[Math.min(compIndex + 1, rates.length - 1)] > 0,
                `${plantType} - CO₂补偿点约${compensation * 100}%`,
                `>${compensation * 100}%时有正速率`,
                `${compensation * 100}%时速率: ${rates[compIndex].toFixed(2)}`
            ));

            const saturationIndex = co2Levels.indexOf(0.15);
            const rateAtSaturation = rates[saturationIndex];
            const maxRate = Math.max(...rates);
            tests.push(this.assert(
                () => Math.abs(rateAtSaturation / maxRate - 1) < 0.05,
                `${plantType} - CO₂饱和特性`,
                '15%时达到饱和',
                `饱和速率: ${rateAtSaturation.toFixed(2)}`
            ));

            const plantIndex = ['C3', 'C4', 'CAM'].indexOf(plantType);
            rates.forEach((rate, i) => {
                if (plantType === 'C3') {
                    this.co2ChartData.labels.push((co2Levels[i] * 100).toFixed(2));
                }
                this.charts.co2.data.datasets[plantIndex].data.push(rate);
            });
        }

        const c4Low = this.getRate('C4', 100, 0.005, 35, 100);
        const c3Low = this.getRate('C3', 100, 0.005, 25, 100);
        tests.push(this.assert(
            () => c4Low > c3Low * 1.5,
            '低CO₂下C4优势明显',
            `C4 > C3 * 1.5`,
            `C4:${c4Low.toFixed(2)}, C3:${c3Low.toFixed(2)}`
        ));

        this.addTestSuite('CO₂补偿点测试', '💨', tests);
        this.charts.co2.update();
        this.updateSummary();
        this.renderResults();
    }

    runTemperatureTests() {
        const tests = [];
        const tempLevels = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50];
        
        for (const plantType of ['C3', 'C4', 'CAM']) {
            const config = this.simulator.plantConfigs[plantType];
            const optimal = config.tempOptimal;
            
            const rates = tempLevels.map(temp => this.getRate(plantType, 100, 0.15, temp, 100));
            
            const maxRate = Math.max(...rates);
            const optimalIndex = rates.indexOf(maxRate);
            const actualOptimal = tempLevels[optimalIndex];
            
            tests.push(this.assert(
                () => Math.abs(actualOptimal - optimal) <= 5,
                `${plantType} - 最适温度约${optimal}°C`,
                `${optimal}°C`,
                `${actualOptimal}°C`
            ));

            const lowTempRate = rates[0];
            tests.push(this.assert(
                () => lowTempRate < maxRate * 0.5,
                `${plantType} - 0°C时速率显著降低`,
                '<50%最大速率',
                `${(lowTempRate/maxRate*100).toFixed(1)}%`
            ));

            const highTempRate = rates[rates.length - 1];
            tests.push(this.assert(
                () => highTempRate < maxRate * 0.6,
                `${plantType} - 50°C时速率显著降低`,
                '<60%最大速率',
                `${(highTempRate/maxRate*100).toFixed(1)}%`
            ));

            const plantIndex = ['C3', 'C4', 'CAM'].indexOf(plantType);
            rates.forEach((rate, i) => {
                if (plantType === 'C3') {
                    this.tempChartData.labels.push(tempLevels[i]);
                }
                this.charts.temp.data.datasets[plantIndex].data.push(rate);
            });
        }

        const c4Rate = this.getRate('C4', 100, 0.15, 40, 100);
        const c3Rate = this.getRate('C3', 100, 0.15, 40, 100);
        tests.push(this.assert(
            () => c4Rate > c3Rate * 1.3,
            '高温下C4耐受性更好',
            `C4 > C3 * 1.3`,
            `C4:${c4Rate.toFixed(2)}, C3:${c3Rate.toFixed(2)}`
        ));

        this.addTestSuite('温度响应曲线测试', '🌡️', tests);
        this.charts.temp.update();
        this.updateSummary();
        this.renderResults();
    }

    runPlantComparisonTests() {
        const tests = [];
        
        for (const plantType of ['C3', 'C4', 'CAM']) {
            const config = this.simulator.plantConfigs[plantType];
            const plantIndex = ['C3', 'C4', 'CAM'].indexOf(plantType);
            
            const lightSatRate = this.getRate(plantType, config.lightSaturation, 0.15, config.tempOptimal, 100);
            const co2CompRate = this.getRate(plantType, 100, config.co2Compensation * 5, config.tempOptimal, 100);
            const optTempRate = this.getRate(plantType, 100, 0.15, config.tempOptimal, 100);
            
            this.simulator.plantType = plantType;
            this.simulator.temperature = config.tempOptimal;
            this.simulator.photorespInhibition = 0;
            this.simulator.calculatePhotosynthesis();
            const photorespRate = this.simulator.photorespLoss;
            
            this.charts.plant.data.datasets[plantIndex].data = [
                config.lightSaturation,
                config.co2Compensation * 100,
                config.tempOptimal,
                photorespRate
            ];
            
            tests.push({
                name: `${plantType} - 效率系数验证`,
                passed: config.efficiency > 0,
                expected: `效率: ${config.efficiency}`,
                actual: `光饱和:${config.lightSaturation}%, CO₂补偿:${(config.co2Compensation*100).toFixed(2)}%`
            });
        }

        const baseRate = this.getRate('C3', 100, 0.15, 25, 100);
        const c4Rate = this.getRate('C4', 100, 0.15, 35, 100);
        const camRate = this.getRate('CAM', 100, 0.15, 30, 100);
        
        tests.push(this.assert(
            () => c4Rate > baseRate * 1.2 && camRate < baseRate,
            '植物效率排序验证',
            'C4 > C3 > CAM',
            `C4:${c4Rate.toFixed(2)}, C3:${baseRate.toFixed(2)}, CAM:${camRate.toFixed(2)}`
        ));

        this.addTestSuite('植物类型对比测试', '🌿', tests);
        this.charts.plant.update();
        this.updateSummary();
        this.renderResults();
    }

    runPhotorespirationTests() {
        const tests = [];
        const inhibitionLevels = [0, 25, 50, 75, 100];
        const tempLevels = [20, 25, 30, 35, 40];
        
        for (const plantType of ['C3', 'C4', 'CAM']) {
            const config = this.simulator.plantConfigs[plantType];
            
            const baseRate = this.getRate(plantType, 100, 0.15, config.tempOptimal, 0);
            const maxInhibitedRate = this.getRate(plantType, 100, 0.15, config.tempOptimal, 100);
            
            tests.push(this.assert(
                () => maxInhibitedRate >= baseRate,
                `${plantType} - 光呼吸抑制提高净速率`,
                `抑制后 >= 抑制前`,
                `原速率:${baseRate.toFixed(2)}, 抑制后:${maxInhibitedRate.toFixed(2)}`
            ));

            const ratesByTemp = tempLevels.map(temp => {
                this.getRate(plantType, 100, 0.15, temp, 0);
                return this.simulator.photorespLoss;
            });
            
            const photorespIncrease = ratesByTemp[ratesByTemp.length - 1] - ratesByTemp[0];
            tests.push(this.assert(
                () => photorespIncrease > 0,
                `${plantType} - 高温增加光呼吸`,
                '40°C > 20°C',
                `增加: ${photorespIncrease.toFixed(1)}%`
            ));
        }

        const c3Base = this.getRate('C3', 100, 0.15, 35, 0);
        const c3Inhibited = this.getRate('C3', 100, 0.15, 35, 100);
        const c4Base = this.getRate('C4', 100, 0.15, 35, 0);
        const c4Inhibited = this.getRate('C4', 100, 0.15, 35, 100);
        
        const c3Gain = ((c3Inhibited - c3Base) / c3Base) * 100;
        const c4Gain = ((c4Inhibited - c4Base) / c4Base) * 100;
        
        tests.push(this.assert(
            () => c3Gain > c4Gain,
            'C3从光呼吸抑制中获益更多',
            'C3增益 > C4增益',
            `C3:+${c3Gain.toFixed(1)}%, C4:+${c4Gain.toFixed(1)}%`
        ));

        this.addTestSuite('光呼吸抑制测试', '🔬', tests);
        this.updateSummary();
        this.renderResults();
    }

    runAllTests() {
        this.testResults = [];
        this.totalTests = 0;
        this.passedTests = 0;
        this.failedTests = 0;
        
        for (const chartKey of ['light', 'co2', 'temp', 'plant']) {
            this.charts[chartKey].data.datasets.forEach(ds => ds.data = []);
            this.charts[chartKey].data.labels = [];
        }
        this.lightChartData = { labels: [], C3: [], C4: [], CAM: [] };
        this.co2ChartData = { labels: [], C3: [], C4: [], CAM: [] };
        this.tempChartData = { labels: [], C3: [], C4: [], CAM: [] };
        
        this.runLightSaturationTests();
        this.runCO2CompensationTests();
        this.runTemperatureTests();
        this.runPlantComparisonTests();
        this.runPhotorespirationTests();
    }

    updateSummary() {
        document.getElementById('totalTests').textContent = this.totalTests;
        document.getElementById('passedTests').textContent = this.passedTests;
        document.getElementById('failedTests').textContent = this.failedTests;
        document.getElementById('passRate').textContent = this.totalTests > 0 
            ? ((this.passedTests / this.totalTests) * 100).toFixed(1) + '%' 
            : '0%';
    }

    renderResults() {
        const container = document.getElementById('testResults');
        container.innerHTML = '';
        
        for (const suite of this.testResults) {
            const suiteEl = document.createElement('div');
            suiteEl.className = 'test-suite';
            
            suiteEl.innerHTML = `
                <h3><span class="test-suite-icon">${suite.icon}</span> ${suite.title}</h3>
            `;
            
            for (const test of suite.tests) {
                const testEl = document.createElement('div');
                testEl.className = `test-case ${test.passed ? 'test-passed' : 'test-failed'}`;
                testEl.innerHTML = `
                    <span class="test-status">${test.passed ? '✅' : '❌'}</span>
                    <span class="test-name">${test.name}</span>
                    <span class="test-expected">期望: ${test.expected}</span>
                    <span class="test-actual">实际: ${test.actual}</span>
                `;
                
                if (test.error && !test.passed) {
                    const errorEl = document.createElement('div');
                    errorEl.className = 'test-error';
                    errorEl.textContent = test.error;
                    testEl.appendChild(errorEl);
                }
                
                suiteEl.appendChild(testEl);
            }
            
            container.appendChild(suiteEl);
        }
    }

    exportReport() {
        const report = {
            generatedAt: new Date().toISOString(),
            summary: {
                total: this.totalTests,
                passed: this.passedTests,
                failed: this.failedTests,
                passRate: this.totalTests > 0 ? (this.passedTests / this.totalTests * 100).toFixed(1) + '%' : '0%'
            },
            testSuites: this.testResults.map(suite => ({
                title: suite.title,
                tests: suite.tests.map(t => ({
                    name: t.name,
                    passed: t.passed,
                    expected: t.expected,
                    actual: t.actual
                }))
            })),
            modelValidation: {
                C3: this.simulator.plantConfigs.C3,
                C4: this.simulator.plantConfigs.C4,
                CAM: this.simulator.plantConfigs.CAM
            }
        };
        
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `photosynthesis-model-test-report-${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.testSuite = new PhotosynthesisTestSuite();
});

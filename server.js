const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const DATA_FILE = path.join(__dirname, 'data.json');

let experimentData = {
  parameters: {
    plantType: 'C3',
    lightIntensity: 50,
    co2Concentration: 0.04,
    temperature: 25,
    photorespInhibition: 0,
    dayNightCycle: false,
    cycleSpeed: 1
  },
  records: [],
  startTime: null
};

function loadData() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      experimentData = JSON.parse(data);
    } catch (e) {
      console.log('数据文件损坏，使用默认数据');
    }
  }
}

function saveData() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(experimentData, null, 2));
}

loadData();

app.get('/api/parameters', (req, res) => {
  res.json(experimentData.parameters);
});

app.post('/api/parameters', (req, res) => {
  experimentData.parameters = req.body;
  saveData();
  res.json({ success: true, parameters: experimentData.parameters });
});

app.post('/api/records', (req, res) => {
  const record = {
    timestamp: new Date().toISOString(),
    ...req.body
  };
  experimentData.records.push(record);
  if (experimentData.records.length > 100) {
    experimentData.records = experimentData.records.slice(-100);
  }
  saveData();
  res.json({ success: true, record });
});

app.get('/api/records', (req, res) => {
  res.json(experimentData.records);
});

app.post('/api/reset', (req, res) => {
  experimentData.records = [];
  experimentData.startTime = new Date().toISOString();
  saveData();
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});

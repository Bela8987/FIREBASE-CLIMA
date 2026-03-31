// ============================================
// APP PRINCIPAL COM AUTO-INICIALIZAÇÃO
// ============================================
class TemperatureApp {
    constructor() {
        console.log('🚀 Inicializando aplicação...');
        
        this.interval = null;
        this.temperatures = [];
        this.timestamps = [];
        this.chart = null;
        this.pendingData = [];
        this.isOnline = navigator.onLine;
        this.isRunning = false;
        
        this.INTERVAL = 5000; // 5 segundos
        this.MAX_POINTS = 20;
        
        this.init();
    }
    
    async init() {
        console.log('📊 Inicializando gráfico...');
        this.initChart();
        
        console.log('💾 Carregando dados salvos...');
        await this.loadData();
        
        console.log('📈 Atualizando interface...');
        this.updateUI();
        
        console.log('🔌 Iniciando monitor de conexão...');
        this.startConnectionMonitor();
        
        console.log('🎬 Iniciando simulação automática...');
        // INICIA AUTOMATICAMENTE A SIMULAÇÃO
        this.start();
        
        // Atualizar contador de dados
        this.updateDataCount();
        
        // Expor globalmente
        window.tempApp = this;
        
        console.log('✅ Aplicação pronta! Simulação rodando a cada 5 segundos');
        this.updateMessage('🚀 Sistema iniciado! Gerando temperaturas a cada 5 segundos', 'success');
    }
    
    initChart() {
        const canvas = document.getElementById('tempChart');
        if (!canvas) {
            console.error('Canvas não encontrado!');
            return;
        }
        
        const ctx = canvas.getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Temperatura °C',
                    data: [],
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                animation: {
                    duration: 500
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `🌡️ ${context.parsed.y}°C`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        min: 0,
                        max: 50,
                        title: {
                            display: true,
                            text: 'Temperatura (°C)',
                            font: {
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: 'rgba(0,0,0,0.1)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Horário',
                            font: {
                                weight: 'bold'
                            }
                        },
                        ticks: {
                            maxRotation: 45,
                            minRotation: 45
                        }
                    }
                }
            }
        });
        
        console.log('✅ Gráfico inicializado');
    }
    
    generateTemp() {
        // Temperatura realista entre 15 e 35 graus
        const base = 25;
        const variation = (Math.random() - 0.5) * 20;
        let temp = base + variation;
        temp = Math.max(15, Math.min(35, temp));
        // Adiciona pequena variação para parecer mais real
        temp += (Math.random() - 0.5) * 0.5;
        return Number(temp.toFixed(1));
    }
    
    async addTemperature(temp) {
        const now = new Date();
        const timestamp = now.toLocaleTimeString('pt-BR');
        
        console.log(`🌡️ Nova temperatura: ${temp}°C às ${timestamp}`);
        
        this.temperatures.push(temp);
        this.timestamps.push(timestamp);
        
        // Limitar tamanho do histórico
        if (this.temperatures.length > 100) {
            this.temperatures.shift();
            this.timestamps.shift();
        }
        
        this.updateUI();
        this.updateDataCount();
        
        // Salvar dados
        const data = {
            temperature: temp,
            timestamp: timestamp,
            date: now.toISOString(),
            formattedDate: now.toLocaleString('pt-BR')
        };
        
        await this.saveData(data);
    }
    
    async saveData(data) {
        // Tentar salvar no Firebase
        if (this.isOnline && window.FirebaseConfig && window.FirebaseConfig.isAvailable()) {
            try {
                const db = window.FirebaseConfig.database;
                await db.ref('temperatures').push(data);
                console.log('✅ Salvo no Firebase:', data.temperature, '°C');
                return;
            } catch (error) {
                console.error('❌ Erro Firebase:', error);
            }
        }
        
        // Fallback: salvar localmente
        this.pendingData.push(data);
        await this.saveToLocalStorage();
        this.updatePendingCount();
        console.log('💾 Salvo localmente (pendente):', data.temperature, '°C');
    }
    
    async saveToLocalStorage() {
        const toSave = {
            temperatures: this.temperatures,
            timestamps: this.timestamps,
            pending: this.pendingData,
            lastUpdate: new Date().toISOString()
        };
        localStorage.setItem('tempAppData', JSON.stringify(toSave));
    }
    
    async loadData() {
        // Carregar do localStorage
        const saved = localStorage.getItem('tempAppData');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.temperatures = data.temperatures || [];
                this.timestamps = data.timestamps || [];
                this.pendingData = data.pending || [];
                console.log(`📦 Carregado localStorage: ${this.temperatures.length} registros`);
                this.updatePendingCount();
            } catch (e) {
                console.error('Erro ao carregar localStorage:', e);
            }
        }
        
        // Se estiver online, tentar carregar do Firebase
        if (this.isOnline && window.FirebaseConfig && window.FirebaseConfig.isAvailable()) {
            try {
                console.log('☁️ Carregando dados do Firebase...');
                const db = window.FirebaseConfig.database;
                const snapshot = await db.ref('temperatures').orderByKey().limitToLast(20).once('value');
                
                const firebaseTemps = [];
                const firebaseTimes = [];
                
                snapshot.forEach(child => {
                    const val = child.val();
                    firebaseTemps.push(val.temperature);
                    firebaseTimes.push(val.timestamp);
                });
                
                if (firebaseTemps.length > 0) {
                    this.temperatures = firebaseTemps;
                    this.timestamps = firebaseTimes;
                    console.log(`☁️ Carregado Firebase: ${this.temperatures.length} registros`);
                }
            } catch (error) {
                console.error('Erro ao carregar Firebase:', error);
            }
        }
        
        this.updateUI();
    }
    
    async sync() {
        if (!this.isOnline) {
            this.updateMessage('⚠️ Sem conexão. Tente novamente mais tarde.', 'error');
            return;
        }
        
        if (this.pendingData.length === 0) {
            this.updateMessage('✅ Nenhum dado pendente para sincronizar', 'success');
            return;
        }
        
        this.updateMessage(`🔄 Sincronizando ${this.pendingData.length} registros...`, 'success');
        
        let synced = 0;
        const failed = [];
        
        for (const data of this.pendingData) {
            try {
                const db = window.FirebaseConfig.database;
                await db.ref('temperatures').push(data);
                synced++;
                console.log(`✅ Sincronizado: ${data.temperature}°C`);
            } catch (error) {
                failed.push(data);
                console.error('❌ Falha ao sincronizar:', error);
            }
        }
        
        this.pendingData = failed;
        await this.saveToLocalStorage();
        this.updatePendingCount();
        
        if (synced > 0) {
            this.updateMessage(`✅ Sincronizado: ${synced} registros`, 'success');
        } else {
            this.updateMessage('❌ Falha na sincronização', 'error');
        }
    }
    
    updateUI() {
        if (this.temperatures.length === 0) {
            document.getElementById('currentTemp').textContent = '--';
            document.getElementById('avgTemp').textContent = '--';
            document.getElementById('maxTemp').textContent = '--';
            document.getElementById('minTemp').textContent = '--';
            return;
        }
        
        const current = this.temperatures[this.temperatures.length - 1];
        const avg = this.temperatures.reduce((a, b) => a + b, 0) / this.temperatures.length;
        const max = Math.max(...this.temperatures);
        const min = Math.min(...this.temperatures);
        
        this.animateValue('currentTemp', current);
        document.getElementById('avgTemp').textContent = avg.toFixed(1);
        document.getElementById('maxTemp').textContent = max.toFixed(1);
        document.getElementById('minTemp').textContent = min.toFixed(1);
        
        this.updateChart();
    }
    
    animateValue(elementId, value) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        const current = parseFloat(element.textContent);
        if (isNaN(current)) {
            element.textContent = value.toFixed(1);
            return;
        }
        
        // Pequena animação
        element.style.transform = 'scale(1.1)';
        element.textContent = value.toFixed(1);
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }
    
    updateChart() {
        if (!this.chart) return;
        
        const lastPoints = this.temperatures.slice(-this.MAX_POINTS);
        const lastTimes = this.timestamps.slice(-this.MAX_POINTS);
        
        this.chart.data.labels = lastTimes;
        this.chart.data.datasets[0].data = lastPoints;
        this.chart.update();
    }
    
    updateDataCount() {
        const countSpan = document.getElementById('dataCount');
        if (countSpan) {
            countSpan.textContent = this.temperatures.length;
        }
    }
    
    updatePendingCount() {
        const countSpan = document.getElementById('pendingCount');
        if (countSpan) {
            countSpan.textContent = this.pendingData.length;
        }
    }
    
    updateMessage(msg, type = 'info') {
        const msgDiv = document.getElementById('message');
        if (!msgDiv) return;
        
        msgDiv.textContent = msg;
        msgDiv.className = `message ${type}`;
        
        // Remove a classe após 3 segundos
        setTimeout(() => {
            if (msgDiv.className.includes(type)) {
                msgDiv.className = 'message';
                msgDiv.textContent = '✅ Sistema ativo';
            }
        }, 3000);
    }
    
    startConnectionMonitor() {
        setInterval(() => {
            const wasOnline = this.isOnline;
            this.isOnline = navigator.onLine;
            
            if (!wasOnline && this.isOnline) {
                console.log('🟢 Conexão restaurada!');
                this.updateMessage('🟢 Conexão restaurada! Sincronizando...', 'success');
                this.sync();
            }
        }, 5000);
    }
    
    start() {
        if (this.isRunning) {
            console.log('⚠️ Simulação já está rodando');
            return;
        }
        
        console.log('🎬 Iniciando simulação...');
        this.isRunning = true;
        
        // Executa imediatamente uma simulação
        this.simulate();
        
        // Configura intervalo
        this.interval = setInterval(() => {
            this.simulate();
        }, this.INTERVAL);
        
        // Atualiza UI
        const simulationStatus = document.getElementById('simulationStatus');
        if (simulationStatus) {
            simulationStatus.textContent = '⚡ Ativo';
            simulationStatus.style.color = '#28a745';
        }
        
        this.updateMessage('▶️ Simulação iniciada! Gerando temperaturas a cada 5 segundos', 'success');
    }
    
    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
            this.isRunning = false;
            
            const simulationStatus = document.getElementById('simulationStatus');
            if (simulationStatus) {
                simulationStatus.textContent = '⏸️ Pausado';
                simulationStatus.style.color = '#dc3545';
            }
            
            console.log('⏹️ Simulação parada');
            this.updateMessage('⏹️ Simulação parada', 'warning');
        }
    }
    
    async simulate() {
        const temp = this.generateTemp();
        await this.addTemperature(temp);
        console.log(`🌡️ [${new Date().toLocaleTimeString()}] Temperatura: ${temp}°C`);
    }
    
    async clear() {
        if (!confirm('⚠️ Tem certeza? Isso apagará TODOS os dados!\n\nEsta ação não pode ser desfeita.')) {
            return;
        }
        
        console.log('🗑️ Limpando todos os dados...');
        
        this.temperatures = [];
        this.timestamps = [];
        this.pendingData = [];
        
        localStorage.removeItem('tempAppData');
        
        if (window.FirebaseConfig && window.FirebaseConfig.isAvailable()) {
            try {
                await window.FirebaseConfig.database.ref('temperatures').remove();
                console.log('✅ Dados do Firebase removidos');
            } catch (e) {
                console.error('Erro ao limpar Firebase:', e);
            }
        }
        
        this.updateUI();
        this.updateDataCount();
        this.updatePendingCount();
        this.updateMessage('🗑️ Todos os dados foram removidos', 'success');
        
        console.log('✅ Dados limpos com sucesso');
    }
}

// ============================================
// INICIALIZAÇÃO AUTOMÁTICA
// ============================================
let tempApp;

// Aguardar o DOM carregar completamente
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM carregado, inicializando aplicação...');
    tempApp = new TemperatureApp();
});

// Fallback: se o DOM já estiver carregado
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        tempApp = new TemperatureApp();
    });
} else {
    // DOM já carregado
    tempApp = new TemperatureApp();
}
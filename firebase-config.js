// ============================================
// CONFIGURAÇÃO DO FIREBASE
// ============================================
// IMPORTANTE: Substitua com suas credenciais do Firebase
// Para obter suas credenciais:
// 1. Acesse https://console.firebase.google.com/
// 2. Crie um novo projeto ou selecione um existente
// 3. Vá em Configurações do Projeto > Seus aplicativos
// 4. Copie as credenciais abaixo

const firebaseConfig = {
  apiKey: "AIzaSyCzWwBK2V8jwAArdaji6qXHBx7esDbk5h4",
  authDomain: "site-01-48bf0.firebaseapp.com",
  databaseURL: "https://site-01-48bf0-default-rtdb.firebaseio.com",
  projectId: "site-01-48bf0",
  storageBucket: "site-01-48bf0.firebasestorage.app",
  messagingSenderId: "330563039641",
  appId: "1:330563039641:web:be827381e91c9535f9e308"
};

let firebaseInitialized = false;
let database = null;

if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "") {
    try {
        if (!firebase.apps || !firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
            database = firebase.database();
            firebaseInitialized = true;
            console.log('✅ Firebase inicializado com sucesso!');
        } else {
            database = firebase.apps[0].database();
            firebaseInitialized = true;
            console.log('✅ Firebase já estava inicializado');
        }
    } catch (error) {
        console.warn('⚠️ Erro ao inicializar Firebase:', error.message);
        console.warn('⚠️ Usando modo offline apenas com localStorage');
        firebaseInitialized = false;
    }
} else {
    console.log('ℹ️ Firebase não configurado. Usando apenas localStorage.');
    firebaseInitialized = false;
}

// Exportar configuração
window.FirebaseConfig = {
    isAvailable: () => firebaseInitialized && database !== null,
    database: database
};
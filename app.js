// app.js - ПОЛНАЯ ИСПРАВЛЕННАЯ ВЕРСИЯ v1.0
console.log('=== ДВОЙНАЯ РЕАЛЬНОСТЬ: ИНИЦИАЛИЗАЦИЯ ===');

// ==================== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ И КЛИЕНТ ====================
// 1. СОЗДАЁМ КЛИЕНТ SUPABASE СРАЗУ, как только библиотеки загружены
let supabaseClient;
if (window.supabase && window.CONFIG) {
    supabaseClient = window.supabase.createClient(
        window.CONFIG.SUPABASE.URL,
        window.CONFIG.SUPABASE.ANON_KEY
    );
    console.log('✓ Суперклиент Supabase создан');
} else {
    console.error('Не хватает библиотек для создания клиента Supabase');
}

// 2. Состояние текущего пользователя
let currentUser = {
    nickname: null,
    path: null,
    role: 'user' // 'user' или 'admin'
};

// 3. Константы путей
const PATHS = window.CONFIG ? window.CONFIG.PATHS : { NAME: 'ИМЯ', RATING: 'РЕЙТИНГ' };

// ==================== ОСНОВНЫЕ ФУНКЦИИ (ГЛОБАЛЬНЫЕ) ====================

// ФУНКЦИЯ 1: Обработка ввода ника
window.handleSubmitNickname = async function() {
    console.log('[1] Кнопка "Войти" нажата');
    
    // Проверяем, создан ли клиент Supabase
    if (!supabaseClient) {
        alert('Ошибка подключения к серверу. Перезагрузите страницу.');
        console.error('supabaseClient не определён');
        return;
    }
    
    const nicknameInput = document.getElementById('nicknameInput');
    const secretInput = document.getElementById('adminKeyInput');
    const nickname = nicknameInput.value.trim();
    const secretKey = secretInput.value.trim();
    
    // Простая валидация
    if (nickname.length < 3) {
        alert('Ник должен быть от 3 символов');
        return;
    }
    if (nickname.length > 20) {
        alert('Ник должен быть не длиннее 20 символов');
        return;
    }
    
    // Показываем загрузку
    document.getElementById('loader').classList.remove('hidden');
    
    try {
        console.log('[2] Проверяем ник в базе...');
        // Проверяем, свободен ли ник
        const { data: existingPlayer, error: checkError } = await supabaseClient
            .from('players')
            .select('nickname')
            .eq('nickname', nickname)
            .maybeSingle();
            
        if (checkError) {
            throw new Error(`Ошибка базы: ${checkError.message}`);
        }
        
        if (existingPlayer) {
            alert('Этот ник уже занят. Выберите другой.');
            document.getElementById('loader').classList.add('hidden');
            return;
        }
        
        console.log('[3] Ник свободен, определяем роль...');
        // Проверяем, не ввёл ли пользователь секретный ключ создателя
        const isCreator = secretKey === window.CONFIG.CREATOR_SECRET_KEY;
        currentUser.role = isCreator ? 'admin' : 'user';
        currentUser.nickname = nickname;
        
        // Сохраняем в локальное хранилище
        localStorage.setItem('dr_nickname', nickname);
        localStorage.setItem('dr_role', currentUser.role);
        
        console.log(`[4] Пользователь "${nickname}" зарегистрирован как ${currentUser.role}`);
        
        // Переходим к выбору пути
        document.getElementById('loader').classList.add('hidden');
        showScreen('choice');
        
    } catch (error) {
        console.error('[ОШИБКА] В handleSubmitNickname:', error);
        alert(`Произошла ошибка: ${error.message}`);
        document.getElementById('loader').classList.add('hidden');
    }
};

// ФУНКЦИЯ 2: Выбор пути
window.handleSelectPath = async function(path) {
    console.log(`[5] Выбран путь: ${path} для пользователя ${currentUser.nickname}`);
    
    if (!currentUser.nickname) {
        alert('Сначала введите ник');
        return;
    }
    
    if (!supabaseClient) {
        alert('Ошибка подключения к серверу');
        return;
    }
    
    // Подтверждение выбора
    const userConfirmed = confirm(`Ты выбираешь путь "${path}".\n\nЭто решение нельзя изменить. Уверен?`);
    if (!userConfirmed) return;
    
    document.getElementById('loader').classList.remove('hidden');
    
    try {
        console.log('[6] Сохраняем игрока в базу...');
        // Сохраняем игрока в таблицу players
        const { error: insertError } = await supabaseClient
            .from('players')
            .insert([{
                nickname: currentUser.nickname,
                path: path,
                role: currentUser.role,
                joined_at: new Date().toISOString() // ИСПРАВЛЕНО: created_at -> joined_at
            }]);
            
        if (insertError) throw insertError;
        
        console.log('[7] Игрок успешно сохранён в базе');
        
        // Обновляем состояние и локальное хранилище
        currentUser.path = path;
        localStorage.setItem('dr_path', path);
        
        // Загружаем и показываем таблицу лидеров
        await loadLeaderboard();
        
        // Если пользователь - создатель, показываем кнопку админ-панели
        if (currentUser.role === 'admin') {
            document.getElementById('admin-panel-link').classList.remove('hidden');
        }
        
        // Показываем экран с таблицей
        document.getElementById('loader').classList.add('hidden');
        showScreen('leaderboard');
        updateUserStatus();
        
    } catch (error) {
        console.error('[ОШИБКА] В handleSelectPath:', error);
        alert(`Ошибка сохранения: ${error.message}`);
        document.getElementById('loader').classList.add('hidden');
    }
};

// ФУНКЦИЯ 3: Загрузка таблицы лидеров
async function loadLeaderboard() {
    console.log('[8] Загружаем таблицу лидеров...');
    
    const listName = document.getElementById('list-name');
    const listRating = document.getElementById('list-rating');
    
    if (!listName || !listRating) return;
    
    try {
        const { data: players, error } = await supabaseClient
            .from('players')
            .select('nickname, path, joined_at, role') // ИСПРАВЛЕНО: created_at -> joined_at
            .order('joined_at', { ascending: true });  // ИСПРАВЛЕНО: created_at -> joined_at
            
        if (error) throw error;
        
        // Разделяем игроков по путям
        const namePlayers = players.filter(p => p.path === PATHS.NAME);
        const ratingPlayers = players.filter(p => p.path === PATHS.RATING);
        
        // Отображаем списки
        renderPlayersList(listName, namePlayers, PATHS.NAME);
        renderPlayersList(listRating, ratingPlayers, PATHS.RATING);
        
        console.log(`[9] Загружено: ${namePlayers.length} игроков(а) ИМЯ, ${ratingPlayers.length} игроков(а) РЕЙТИНГ`);
        
    } catch (error) {
        console.error('[ОШИБКА] В loadLeaderboard:', error);
        listName.innerHTML = '<div class="p-4 text-center text-red-400">Ошибка загрузки</div>';
        listRating.innerHTML = '<div class="p-4 text-center text-red-400">Ошибка загрузки</div>';
    }
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================

// Переключение экранов
function showScreen(screenId) {
    console.log(`Переключаем на экран: ${screenId}`);
    ['nickname', 'choice', 'leaderboard'].forEach(id => {
        const element = document.getElementById(`screen-${id}`);
        if (element) element.classList.add('hidden');
    });
    const target = document.getElementById(`screen-${screenId}`);
    if (target) target.classList.remove('hidden');
}

// Обновление статуса пользователя
function updateUserStatus() {
    const statusElement = document.getElementById('user-status');
    if (statusElement && currentUser.nickname && currentUser.path) {
        statusElement.innerHTML = `
            <span class="font-bold">${currentUser.nickname}</span>
            <span class="text-gray-400"> | Путь: </span>
            <span class="font-bold ${currentUser.path === PATHS.NAME ? 'text-purple-400' : 'text-blue-400'}">
                ${currentUser.path}
            </span>
            ${currentUser.role === 'admin' ? '<span class="ml-2 text-yellow-400">👑</span>' : ''}
        `;
    }
}

// Отрисовка списка игроков
function renderPlayersList(container, players, pathType) {
    if (!players || players.length === 0) {
        container.innerHTML = '<div class="p-4 text-center text-gray-500">Здесь пока никого</div>';
        return;
    }
    
    let html = '';
    players.forEach((player, index) => {
        const date = new Date(player.joined_at).toLocaleDateString('ru-RU'); // ИСПРАВЛЕНО: created_at -> joined_at
        const isCurrentUser = player.nickname === currentUser.nickname;
        const isAdmin = player.role === 'admin';
        
        html += `
            <div class="p-3 mb-2 rounded-lg ${isCurrentUser ? 'bg-blue-900/30' : 'bg-gray-900/30'}">
                <div class="flex justify-between items-center">
                    <div>
                        <span class="font-bold ${isCurrentUser ? 'text-blue-300' : ''}">
                            ${player.nickname}
                            ${isCurrentUser ? ' (Вы)' : ''}
                        </span>
                        ${isAdmin ? '<span class="ml-2 px-2 py-1 text-xs bg-yellow-900/50 text-yellow-300 rounded">Архитектор</span>' : ''}
                        <div class="text-xs text-gray-500 mt-1">вошёл ${date}</div>
                    </div>
                    <div class="${pathType === PATHS.NAME ? 'text-purple-400' : 'text-blue-400'}">
                        ${pathType === PATHS.NAME ? '🏆' : '📊'}
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// ==================== ИНИЦИАЛИЗАЦИЯ ====================

// Проверяем, есть ли сохранённая сессия
function checkSavedSession() {
    const savedNickname = localStorage.getItem('dr_nickname');
    const savedPath = localStorage.getItem('dr_path');
    const savedRole = localStorage.getItem('dr_role');
    
    if (savedNickname && savedPath) {
        console.log('Восстанавливаем сохранённую сессию:', savedNickname);
        currentUser = {
            nickname: savedNickname,
            path: savedPath,
            role: savedRole || 'user'
        };
        
        // Если есть сохранённая сессия, сразу показываем таблицу лидеров
        showScreen('leaderboard');
        loadLeaderboard();
        updateUserStatus();
        
        // Если пользователь - админ, показываем кнопку админки
        if (currentUser.role === 'admin') {
            document.getElementById('admin-panel-link').classList.remove('hidden');
        }
    } else {
        // Иначе показываем экран ввода ника
        showScreen('nickname');
    }
}

// Привязка событий после загрузки страницы
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== DOM ЗАГРУЖЕН ===');
    
    // 1. Привязываем кнопку "Совершить вход"
    const submitBtn = document.getElementById('submitNicknameBtn');
    if (submitBtn) {
        submitBtn.addEventListener('click', handleSubmitNickname);
        console.log('✓ Кнопка "Совершить вход" привязана');
    }
    
    // 2. Привязываем карточки выбора пути
    const cardName = document.getElementById('card-name');
    if (cardName) {
        cardName.addEventListener('click', () => handleSelectPath(PATHS.NAME));
        console.log('✓ Карточка "ИМЯ" привязана');
    }
    
    const cardRating = document.getElementById('card-rating');
    if (cardRating) {
        cardRating.addEventListener('click', () => handleSelectPath(PATHS.RATING));
        console.log('✓ Карточка "РЕЙТИНГ" привязана');
    }
    
    // 3. Enter в поле ввода ника
    const nicknameInput = document.getElementById('nicknameInput');
    if (nicknameInput) {
        nicknameInput.addEventListener('keypress', function(event) {
            if (event.key === 'Enter') {
                handleSubmitNickname();
            }
        });
        console.log('✓ Enter в поле ника привязан');
    }
    
    // 4. Проверяем сохранённую сессию
    checkSavedSession();
    
    console.log('=== ИНИЦИАЛИЗАЦИЯ ЗАВЕРШЕНА ===');
});

console.log('=== APP.JS ЗАГРУЖЕН УСПЕШНО ===');
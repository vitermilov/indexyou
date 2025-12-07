// Инициализация Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand(); // Развернуть приложение на весь экран

// Состояние приложения
let userData = null;
let userSettings = {
    subscribed: false,
    times: {
        morning: '07:00',
        day: '13:00',
        evening: '19:00'
    },
    texts: {
        general: '⏰ Напоминание! Не забудьте выполнить ваши задачи!',
        morning: null,
        day: null,
        evening: null
    },
    enabled: {
        morning: true,
        day: true,
        evening: true
    },
    stats: {
        total: 0,
        nextReminder: '--:--'
    }
};

// API бэкенда
const API_URL = 'https://your-backend.com/api'; // Замените на ваш URL

// Инициализация приложения
async function initApp() {
    try {
        // Получаем данные пользователя из Telegram
        const user = tg.initDataUnsafe.user;
        if (user) {
            userData = {
                id: user.id,
                firstName: user.first_name,
                lastName: user.last_name,
                username: user.username
            };
            updateUserInfo();
        }

        // Загружаем настройки пользователя
        await loadUserSettings();

        // Обновляем интерфейс
        updateUI();

        // Запускаем обновление времени
        updateCurrentTime();

    } catch (error) {
        console.error('Ошибка инициализации:', error);
        showNotification('Ошибка загрузки данных', 'error');
    }
}

// Обновление информации о пользователе
function updateUserInfo() {
    if (userData) {
        const userName = document.getElementById('userName');
        let name = userData.firstName || '';
        if (userData.lastName) name += ' ' + userData.lastName;
        if (userData.username) name += ` (@${userData.username})`;
        userName.textContent = name;
    }
}

// Загрузка настроек пользователя
async function loadUserSettings() {
    try {
        if (!userData) return;

        // В реальном приложении здесь будет запрос к API
        // const response = await fetch(`${API_URL}/settings/${userData.id}`);
        // const data = await response.json();

        // Для демо используем localStorage
        const savedSettings = localStorage.getItem(`reminder_settings_${userData.id}`);
        if (savedSettings) {
            userSettings = { ...userSettings, ...JSON.parse(savedSettings) };
        }

    } catch (error) {
        console.error('Ошибка загрузки настроек:', error);
    }
}

// Сохранение настроек
async function saveSettings() {
    try {
        if (!userData) return;

        // В реальном приложении здесь будет запрос к API
        // await fetch(`${API_URL}/settings/${userData.id}`, {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify(userSettings)
        // });

        // Для демо используем localStorage
        localStorage.setItem(`reminder_settings_${userData.id}`, JSON.stringify(userSettings));

        showNotification('Настройки сохранены!', 'success');

    } catch (error) {
        console.error('Ошибка сохранения настроек:', error);
        showNotification('Ошибка сохранения', 'error');
    }
}

// Обновление интерфейса
function updateUI() {
    // Статус подписки
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    const toggleBtn = document.getElementById('toggleSubscription');
    const toggleText = document.getElementById('toggleText');

    if (userSettings.subscribed) {
        statusDot.className = 'status-dot active';
        statusText.textContent = 'Подписан';
        toggleBtn.className = 'btn btn-danger';
        toggleText.textContent = 'Отписаться';
        toggleBtn.onclick = unsubscribe;
    } else {
        statusDot.className = 'status-dot';
        statusText.textContent = 'Не подписан';
        toggleBtn.className = 'btn btn-primary';
        toggleText.textContent = 'Подписаться';
        toggleBtn.onclick = subscribe;
    }

    // Время напоминаний
    document.getElementById('morningTime').textContent = userSettings.times.morning;
    document.getElementById('dayTime').textContent = userSettings.times.day;
    document.getElementById('eveningTime').textContent = userSettings.times.evening;

    document.getElementById('morningInput').value = userSettings.times.morning;
    document.getElementById('dayInput').value = userSettings.times.day;
    document.getElementById('eveningInput').value = userSettings.times.evening;

    // Тексты
    document.getElementById('generalText').value = userSettings.texts.general;
    document.getElementById('morningText').value = userSettings.texts.morning || '';
    document.getElementById('dayText').value = userSettings.texts.day || '';
    document.getElementById('eveningText').value = userSettings.texts.evening || '';

    // Переключатели
    document.getElementById('toggleMorning').checked = userSettings.enabled.morning;
    document.getElementById('toggleDay').checked = userSettings.enabled.day;
    document.getElementById('toggleEvening').checked = userSettings.enabled.evening;

    // Статистика
    document.getElementById('totalReminders').textContent = userSettings.stats.total;
    document.getElementById('activeReminders').textContent =
        Object.values(userSettings.enabled).filter(v => v).length;
    document.getElementById('nextReminder').textContent = userSettings.stats.nextReminder;

    // Часовой пояс
    document.getElementById('timezone').textContent = Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// Подписка
async function subscribe() {
    try {
        userSettings.subscribed = true;
        await saveSettings();
        updateUI();
        showNotification('Вы подписались на напоминания!', 'success');

        // Отправляем уведомление в Telegram
        tg.sendData(JSON.stringify({
            action: 'subscribe',
            userId: userData.id
        }));

    } catch (error) {
        console.error('Ошибка подписки:', error);
        showNotification('Ошибка подписки', 'error');
    }
}

// Отписка
async function unsubscribe() {
    try {
        userSettings.subscribed = false;
        await saveSettings();
        updateUI();
        showNotification('Вы отписались от напоминаний', 'warning');

        // Отправляем уведомление в Telegram
        tg.sendData(JSON.stringify({
            action: 'unsubscribe',
            userId: userData.id
        }));

    } catch (error) {
        console.error('Ошибка отписки:', error);
        showNotification('Ошибка отписки', 'error');
    }
}

// Сохранение времени
async function saveTime(type) {
    const inputId = `${type}Input`;
    const timeValue = document.getElementById(inputId).value;

    if (!timeValue) {
        showNotification('Введите время', 'error');
        return;
    }

    userSettings.times[type] = timeValue;
    await saveSettings();
    updateUI();
}

// Сохранение общего текста
async function saveGeneralText() {
    const text = document.getElementById('generalText').value.trim();

    if (!text) {
        showNotification('Введите текст', 'error');
        return;
    }

    userSettings.texts.general = text;
    // Сбрасываем индивидуальные тексты при установке общего
    userSettings.texts.morning = null;
    userSettings.texts.day = null;
    userSettings.texts.evening = null;

    await saveSettings();
    updateUI();
}

// Сохранение индивидуального текста
async function saveSpecificText(type) {
    const inputId = `${type}Text`;
    const text = document.getElementById(inputId).value.trim();

    if (!text) {
        // Если текст пустой, удаляем индивидуальный текст
        userSettings.texts[type] = null;
        showNotification('Индивидуальный текст удален', 'warning');
    } else {
        userSettings.texts[type] = text;
        showNotification(`Текст для ${getTimeName(type)} сохранен`, 'success');
    }

    await saveSettings();
    updateUI();
}

// Включение всех напоминаний
async function enableAllReminders() {
    userSettings.enabled.morning = true;
    userSettings.enabled.day = true;
    userSettings.enabled.evening = true;

    document.getElementById('toggleMorning').checked = true;
    document.getElementById('toggleDay').checked = true;
    document.getElementById('toggleEvening').checked = true;

    await saveSettings();
    updateUI();
    showNotification('Все напоминания включены', 'success');
}

// Выключение всех напоминаний
async function disableAllReminders() {
    userSettings.enabled.morning = false;
    userSettings.enabled.day = false;
    userSettings.enabled.evening = false;

    document.getElementById('toggleMorning').checked = false;
    document.getElementById('toggleDay').checked = false;
    document.getElementById('toggleEvening').checked = false;

    await saveSettings();
    updateUI();
    showNotification('Все напоминания выключены', 'warning');
}

// Отправка тестового напоминания
async function sendTestReminder() {
    try {
        showNotification('Тестовое напоминание отправлено!', 'success');

        // Отправляем в Telegram
        tg.sendData(JSON.stringify({
            action: 'test_reminder',
            userId: userData.id
        }));

    } catch (error) {
        console.error('Ошибка отправки:', error);
        showNotification('Ошибка отправки', 'error');
    }
}

// Сброс настроек
async function resetSettings() {
    if (confirm('Вы уверены, что хотите сбросить все настройки?')) {
        userSettings = {
            subscribed: false,
            times: {
                morning: '07:00',
                day: '13:00',
                evening: '19:00'
            },
            texts: {
                general: '⏰ Напоминание! Не забудьте выполнить ваши задачи!',
                morning: null,
                day: null,
                evening: null
            },
            enabled: {
                morning: true,
                day: true,
                evening: true
            },
            stats: {
                total: 0,
                nextReminder: '--:--'
            }
        };

        await saveSettings();
        updateUI();
        showNotification('Настройки сброшены', 'success');
    }
}

// Вспомогательные функции
function getTimeName(type) {
    const names = {
        morning: 'утреннего',
        day: 'дневного',
        evening: 'вечернего'
    };
    return names[type] || type;
}

function toggleAccordion(id) {
    const content = document.getElementById(id);
    const header = content.previousElementSibling;
    const icon = header.querySelector('i');

    content.classList.toggle('show');
    if (content.classList.contains('show')) {
        icon.className = 'fas fa-caret-up';
    } else {
        icon.className = 'fas fa-caret-down';
    }
}

function openHelp() {
    document.getElementById('helpModal').classList.add('show');
}

function closeHelp() {
    document.getElementById('helpModal').classList.remove('show');
}

// Уведомления
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    const text = document.getElementById('notificationText');

    text.textContent = message;
    notification.className = 'notification';

    // Цвет в зависимости от типа
    if (type === 'success') {
        notification.style.backgroundColor = 'var(--success-color)';
    } else if (type === 'error') {
        notification.style.backgroundColor = 'var(--danger-color)';
    } else if (type === 'warning') {
        notification.style.backgroundColor = 'var(--warning-color)';
    } else {
        notification.style.backgroundColor = 'var(--info-color)';
    }

    notification.classList.add('show');

    // Автоматическое скрытие
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Обновление текущего времени
function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit'
    });

    // Обновляем следующее напоминание
    const nextTime = calculateNextReminder();
    if (nextTime) {
        userSettings.stats.nextReminder = nextTime;
        document.getElementById('nextReminder').textContent = nextTime;
    }

    // Обновляем каждую минуту
    setTimeout(updateCurrentTime, 60000);
}

// Расчет следующего напоминания
function calculateNextReminder() {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const times = [
        { time: parseTime(userSettings.times.morning), enabled: userSettings.enabled.morning, name: 'утреннее' },
        { time: parseTime(userSettings.times.day), enabled: userSettings.enabled.day, name: 'дневное' },
        { time: parseTime(userSettings.times.evening), enabled: userSettings.enabled.evening, name: 'вечернее' }
    ];

    // Фильтруем включенные напоминания
    const enabledTimes = times.filter(t => t.enabled);

    // Находим ближайшее
    let nextTime = null;
    let minDiff = Infinity;

    for (const t of enabledTimes) {
        let diff = t.time - currentTime;
        if (diff < 0) diff += 24 * 60; // Если уже прошло, берем на завтра

        if (diff < minDiff) {
            minDiff = diff;
            nextTime = t;
        }
    }

    if (nextTime) {
        const hours = Math.floor(nextTime.time / 60);
        const minutes = nextTime.time % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }

    return '--:--';
}

// Парсинг времени из строки
function parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
}

// Слушатели событий для переключателей
document.addEventListener('DOMContentLoaded', () => {
    // Инициализация
    initApp();

    // Слушатели для переключателей
    document.getElementById('toggleMorning').addEventListener('change', async (e) => {
        userSettings.enabled.morning = e.target.checked;
        await saveSettings();
        updateUI();
    });

    document.getElementById('toggleDay').addEventListener('change', async (e) => {
        userSettings.enabled.day = e.target.checked;
        await saveSettings();
        updateUI();
    });

    document.getElementById('toggleEvening').addEventListener('change', async (e) => {
        userSettings.enabled.evening = e.target.checked;
        await saveSettings();
        updateUI();
    });

    // Закрытие модального окна по клику вне его
    document.getElementById('helpModal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('helpModal')) {
            closeHelp();
        }
    });

    // Обработка данных от бота
    tg.onEvent('webAppDataReceived', (data) => {
        console.log('Данные от бота:', data);
        // Здесь можно обработать данные от бота
    });
});

// Готовность Telegram Web App
tg.ready();
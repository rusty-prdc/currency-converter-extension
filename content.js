// Резервные курсы (сработают вручную, если API не ответит или нет интернета)
const MANUAL_RATES = {
    "USD": 90,
    "EUR": 98,
    "GBP": 115,
    "JPY": 0.6,
    "CNY": 12.5,
    "USDT": 90
};

// Сюда запишутся живые курсы из интернета
let CURRENT_RATES = { ...MANUAL_RATES };

const SYMBOL_TO_CODE = {
    "$": "USD",
    "€": "EUR",
    "£": "GBP",
    "¥": "JPY",
    "元": "CNY"
};

// Функция загрузки актуальных курсов через бесплатное API
async function loadLiveRates() {
    try {
        // Используем надежное и быстрое API котировок к рублю
        const response = await fetch('https://open.er-api.com/v6/latest/RUB');
        if (!response.ok) throw new Error('Ошибка сети');
        
        const data = await response.json();
        const rubRates = data.rates; // Здесь курсы в формате "сколько валюты в 1 рубле"

        if (rubRates) {
            // Пересчитываем в привычный формат: сколько рублей за 1 единицу валюты
            CURRENT_RATES["USD"] = 1 / rubRates["USD"];
            CURRENT_RATES["EUR"] = 1 / rubRates["EUR"];
            CURRENT_RATES["GBP"] = 1 / rubRates["GBP"];
            CURRENT_RATES["JPY"] = 1 / rubRates["JPY"];
            CURRENT_RATES["CNY"] = 1 / rubRates["CNY"];
            // Крипту USDT привязываем к курсу USD с биржи
            CURRENT_RATES["USDT"] = CURRENT_RATES["USD"];
            
            console.log("Курсы валют успешно обновлены через API:", CURRENT_RATES);
        }
    } catch (error) {
        console.log("API недоступно. Используются ручные резервные курсы:", CURRENT_RATES);
        // Если API упало, CURRENT_RATES остаются равными MANUAL_RATES
    }
}

function convertCurrency() {
    chrome.storage.local.get(['enabled'], (res) => {
        if (res.enabled === false) return; 

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let textNode;

        const regex = /(?:(\$|€|£|¥|元)\s*(\d+[\d\s.,]*))|(?:(\d+[\d\s.,]*)\s*(USD|EUR|GBP|JPY|CNY|USDT))/gi;

        while (textNode = walker.nextNode()) {
            let text = textNode.nodeValue;
            if (regex.test(text)) {
                textNode.nodeValue = text.replace(regex, (match, symbol, numBefore, numAfter, code) => {
                    let rawNum = numBefore || numAfter;
                    let currencyCode = code ? code.toUpperCase() : SYMBOL_TO_CODE[symbol];
                    
                    let cleanNum = parseFloat(rawNum.replace(/\s/g, '').replace(',', '.'));
                    
                    if (isNaN(cleanNum) || !CURRENT_RATES[currencyCode]) return match;

                    // Считаем по актуальному курсу (из API или ручному)
                    let converted = Math.round(cleanNum * CURRENT_RATES[currencyCode]);
                    let formattedNum = converted.toLocaleString('ru-RU');

                    return symbol ? `${formattedNum} ₽` : `${formattedNum} RUB`;
                });
            }
        }
    });
}

// Сначала загружаем курсы из API, затем запускаем отслеживание страницы
loadLiveRates().then(() => {
    convertCurrency();
    const observer = new MutationObserver(convertCurrency);
    observer.observe(document.body, { childList: true, subtree: true });
});
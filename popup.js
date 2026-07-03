const checkbox = document.getElementById('workStatus');

// Загружаем сохраненное состояние тумблера из памяти браузера
chrome.storage.local.get(['enabled'], (res) => {
    if (checkbox) {
        // Если в памяти еще нет значения, по умолчанию считаем, что расширение включено
        checkbox.checked = res.enabled !== false;
    }
});

// Слушаем изменения положения тумблера
if (checkbox) {
    checkbox.addEventListener('change', () => {
        chrome.storage.local.set({ enabled: checkbox.checked }, () => {
            // Находим активную вкладку и перезагружаем её, чтобы включить/выключить перевод цен
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]?.id) {
                    chrome.tabs.reload(tabs[0].id);
                }
            });
        });
    });
}
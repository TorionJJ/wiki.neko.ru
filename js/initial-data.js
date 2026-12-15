/* =============== СТАРТОВЫЕ ДАННЫЕ =============== */
function getInitialData() {
  return {
    topBanners: [{ id: 'b-sochi-prepay', color: 'red', icon: '⚠️', text: 'Город Сочи, улица Урожайная (по всей улице);\nГород Сочи, Адлерский район, село Веселое (по всей территории села):\nсотруднику необходимо проинформировать клиента о том, что отгрузка данного заказа возможна только после внесения 100% предоплаты.' }],
    categories: [
      { id: 'cat-scripts', title: 'БЫСТРЫЙ СТАРТ / СКРИПТЫ', page: 'main', sections: [
        { id: 'sec-1796130089388', emoji: '📌', title: 'Расчёт зарплаты', items: [
          { type: 'card', id: 'c-1796132409821', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Мотивация ЧАТЫ ГП', desc: '', collapsible: false, fullHTML: '<table><tbody><tr><th>Конверсия из чата в заказ</th><th>% от валовой</th></tr><tr><td><b>&lt; 11%</b></td><td>2,9%</td></tr><tr><td><b>от 11%</b></td><td>3,4%</td></tr><tr><td><b>от 13%</b></td><td>3,7%</td></tr><tr><td><b>от 16%</b></td><td>3,8%</td></tr><tr><td><b>от 18%</b></td><td>3,9%</td></tr><tr><td><b>от 20%</b></td><td>4%</td></tr></tbody></table>' },
          { type: 'card', id: 'c-1796132873724', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Единороги', desc: '', collapsible: false, fullHTML: '<table><tbody><tr><th>Стоимость продаж</th><th>Дополнительный % от стоимости продаж</th></tr><tr><td>до 500 000 р.</td><td>1,5% от суммы отгрузки</td></tr><tr><td>от 500 000 р. до 1 000 000 р.</td><td>2% от суммы отгрузки</td></tr><tr><td>от 1 000 000 р.</td><td>3% от суммы отгрузки</td></tr></tbody></table>' },
          { type: 'card', id: 'c-1796198682018-396', size: 'Full', badge: 'INFO', badgeClass: 'badge-info', title: 'ОПТ/КОРП', desc: '', collapsible: false, fullHTML: '<table><tbody><tr><th>Направление</th><th>Ставка</th></tr><tr><td>Опт / Корп</td><td>1,9% от валовой</td></tr></tbody></table>' }
        ]},
        { id: 'sec-scripts', emoji: '⚙️', title: 'Основные скрипты', items: [
          { type: 'card', id: 'c1', size: 'S', badge: 'INFO', badgeClass: 'badge-info', title: 'Заказы до 2024 года, включая 2024', desc: 'Алгоритм обработки обращений, связанных с качеством товара, приобретённого до 2024 года:', fullHTML: '', collapsible: false },
          { type: 'card', id: 'c-1795899199161', size: 'S', badge: 'INFO', badgeClass: 'badge-info', title: 'Обмен и возврат', desc: 'Потребитель вправе отказаться от товара в любое время до его передачи, а после передачи товара — в течение семи дней.', fullHTML: '', collapsible: false },
          { type: 'card', id: 'c-1795899649792', size: 'S', badge: 'INFO', badgeClass: 'badge-info', title: 'Рекламация в ЛК', desc: 'Обращение можно зарегистрировать через личный кабинет.', fullHTML: '', collapsible: false },
          { type: 'card', id: 'c-1795899778060', size: 'S', badge: 'INFO', badgeClass: 'badge-info', title: 'Подтверждение в MAX', desc: 'В MAX можно подтвердить доставку без звонка: за день до доставки вам поступит уведомление в приложение. Звонить не будут.', fullHTML: '', collapsible: false },
          { type: 'card', id: 'c-1795900708092', size: 'S', badge: 'INFO', badgeClass: 'badge-info', title: 'Товар на выбор', desc: 'Мы не осуществляем доставку товара «на выбор» или «посмотреть». Все характеристики и фотографии товаров размещены на сайте — с ними можно ознакомиться заранее.', fullHTML: '', collapsible: false },
          { type: 'card', id: 'c-1795900890427', size: 'S', badge: 'INFO', badgeClass: 'badge-info', title: 'Точное время доставки', desc: 'За день до доставки позвоните нам на линию — вас соединят с водителем, и он назовёт точное время доставки.', fullHTML: '', collapsible: false }
        ]}
      ]},
      { id: 'cat-delivery', title: 'ДОСТАВКА И УСЛОВИЯ', page: 'main', sections: [
        { id: 'sec-regions', emoji: '🚚', title: 'Доставка и условия', items: [
          { type: 'card', id: 'c-stub-delivery', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Раздел в наполнении', desc: 'Здесь появятся скрипты и правила по доставке и условиям работы.', fullHTML: '', collapsible: false },
          { type: 'card', id: 'c-stub-delivery-2', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Второй блок M', desc: 'Два блока M стоят в одной строке.', fullHTML: '', collapsible: false }
        ]}
      ]},
      { id: 'cat-products', title: 'ТОВАРЫ И ПОДБОР', page: 'main', sections: [
        { id: 'sec-geberit', emoji: '🛒', title: 'Подбор товара', items: [
          { type: 'card', id: 'c-stub-products', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Раздел в наполнении', desc: 'Здесь появятся инструкции по подбору и заказу товара.', fullHTML: '', collapsible: false }
        ]}
      ]},
      { id: 'cat-podbor', title: 'ИНФОРМАЦИЯ ГП', page: 'podbor', sections: [
        { id: 'sec-podbor-1', emoji: '📖', title: 'Алгоритм подбора', items: [
          { type: 'card', id: 'c-podbor-1', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Раздел в наполнении', desc: 'Здесь появится инструкция по подбору ГП.', fullHTML: '', collapsible: false }
        ]}
      ]},
      { id: 'cat-info', title: 'ИНФОРМАЦИЯ ГО', page: 'info', sections: [
        { id: 'sec-info-1', emoji: '📋', title: 'Общая информация', items: [
          { type: 'card', id: 'c-info-1', size: 'M', badge: 'INFO', badgeClass: 'badge-info', title: 'Раздел в наполнении', desc: 'Здесь появится информация по ГО.', fullHTML: '', collapsible: false }
        ]}
      ]}
    ]
  };
}

/* =============== МИГРАЦИЯ =============== */
function migrateData() {
  if (!DATA) return;
  let changed = false;
  (DATA.categories || []).forEach(cat => {
    if (cat.page === undefined) {
      if (cat.id === 'cat-podbor') cat.page = 'podbor';
      else if (cat.id === 'cat-info') cat.page = 'info';
      else cat.page = 'main';
      changed = true;
    }
    (cat.sections || []).forEach(sec => {
      if (Array.isArray(sec.items) && !sec.cards) {
        sec.items = sec.items.map(it => it.type ? it : { type: 'card', ...it });
      } else {
        const items = [];
        (sec.bannersTop || []).forEach(b => items.push({ type: 'banner', ...b }));
        (sec.cards || []).forEach(c => items.push({ type: 'card', ...c }));
        (sec.bannersBottom || []).forEach(b => items.push({ type: 'banner', ...b }));
        sec.items = items;
        delete sec.cards; delete sec.bannersTop; delete sec.bannersBottom;
        changed = true;
      }
    });
  });
  if (changed) saveData();
}

function getVisibleCategories() {
  if (!DATA) return [];
  return DATA.categories.filter(c => c.page === currentPage);
}

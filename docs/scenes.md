# Анимация и сцены

Открой [эталон](../examples/jtail/presentation.html) и нажми →. Чтобы увидеть кадр без движения, добавь к адресу HTML `?motion=static#3` (цифра — номер слайда). Для сравнения по всем восьми экранам открой [контактный лист](../examples/jtail/overview.jpg).

| № | Что видно зрителю | Как повторить |
|---|---|---|
| 1. Обложка | Маятник передаёт импульс, в кассе меняется сумма, чек выходит и растворяется по ходу движения. | [SVG предметов](../examples/jtail/src/illustrations/figure.svg), [drawCover, preparePaper, feedPaper](../examples/jtail/src/illustrations/loop.js). Геометрию бумаги готовят заранее, движение считает один requestAnimationFrame. |
| 2. Перенос товаров | Выбор товаров и кнопка импорта слева. Справа легонько пульсируют скелетоны, карточки занимают их места. В статике витрина заполнена. | [Разметка](../examples/jtail/src/editorial/import/scene.html), [микроанимации](../examples/jtail/src/editorial/import/scene.css), метод drawImport в том же loop.js. |
| 3. Витрины партнёров | Светящиеся точки летят из разных магазинов, иногда одновременно. По прибытии набегает счётчик на светлом экране. | [Маршруты и киоски](../examples/jtail/src/illustrations/order-network.svg), drawNetwork и drawOrderCount в loop.js. Время отправления и размер партии заданы для каждого маршрута. |
| 4. Склад | Потоки своего магазина и нескольких партнёров сходятся на одном складе. Заказ уходит к покупателям. | [Схема](../examples/jtail/src/editorial/warehouse.html), runWarehouse и showStock в [источнике слайда](../examples/jtail/src/template.html). Точка следует длине настоящего SVG-пути. |
| 5. Сервисы | Оплата, чек и доставка читаются как последовательность шагов рядом с фото. | Раздел checkout в [источнике](../examples/jtail/src/template.html) и стили checkout-steps в [design.css](../examples/jtail/src/editorial/design.css). Постоянные стрелки сохраняют смысл в любой момент. |
| 6. Тариф | Простая формула и чек, который появляется до полного кадра. | [Геометрия чека](../examples/jtail/src/illustrations/fee-receipt.svg), CSS-анимация fee-reveal в design.css. Для аналогичного появления достаточно CSS. |
| 7. Экономика | Оба столбика начинают с 10 млн ₽. Сначала по очереди отделяются шесть расходов маркетплейса. После короткой паузы столбик Jtail уменьшается на комиссию и подписку. | [Данные и статичный SVG](../examples/jtail/src/editorial/economics.py), [RevenueComparison](../examples/jtail/src/editorial/economics-motion.js). Суммы и геометрию вычисляй из одних данных. |
| 8. Аркада | Меню → вид витрины → товары → домен → готовый магазин. Доступны автопоказ и ручной выбор. | [Корпус](../examples/jtail/src/illustrations/launch.svg), [ShopArcade и спрайты](../examples/jtail/src/editorial/arcade/game.js), [готовая петля](../examples/jtail/arcade-loop.webp). |

## Как выбирать реализацию

Для простых появлений и каскадов открой [готовые приёмы frontend-slides](../.agents/skills/frontend-slides/animation-patterns.md). Для схемы начни с данных и связей в diagram-design. Когда важен момент события, например поступление заказа или выбор товара, перенеси соответствующий контроллер из эталона. Начни со статического содержательного кадра. Затем собери исходное состояние, действие и переход к следующему кадру.

## Подключение в новом проекте

В папке презентации находятся slides.html, style.css и motion.js. Общий контроллер отправляет DOM-событие slidechange после активации слайда. В detail доступны slide и index (от нуля). Обработчики регистрируются в motion.js до первого события. Для простого примера ниже добавь класс demo своему слайду и класс signal видимому результату внутри. Базовая разметка уже показывает результат.

```js
const demo = document.querySelector('.slide.demo');
const signal = demo.querySelector('.signal');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let effect;
let printing = false;
function sync() {
  effect?.cancel();
  const quiet = document.documentElement.classList.contains('launch-static') || reduce.matches;
  if (!demo.classList.contains('active') || document.hidden || quiet || printing) return;
  effect = signal.animate(
    [{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1, transform: 'translateY(0)'}],
    {duration: 350, easing: 'cubic-bezier(.22,.72,.28,1)'}
  );
}
document.addEventListener('slidechange', sync);
document.addEventListener('visibilitychange', sync);
reduce.addEventListener('change', sync);
addEventListener('beforeprint', () => { printing = true; sync(); });
addEventListener('afterprint', () => { printing = false; sync(); });
```

Для циклов сохраняй ID таймера или кадра и отменяй его при выходе. При возврате заранее выбери поведение — продолжение потока или новый показ. Проверь повторный вход до окончания первого цикла. В интерактивных сценах проверь, что одно нажатие двигает игру на один шаг и не листает саму презентацию.

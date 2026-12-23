/**
 * 海外旅行データを読み込んで表示するスクリプト
 */

document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('trips-container');
    const upcomingSection = document.getElementById('upcoming-section');
    const upcomingContainer = document.getElementById('upcoming-trips-container');

    try {
        const response = await fetch('/data/travel.json');
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        const travelData = await response.json();
        const upcomingTrips = travelData.upcomingTrips || [];
        const trips = travelData.trips || [];

        // 合計日数を設定
        renderTotalDays(travelData.totalDays);

        // 今後の予定をレンダリング
        if (upcomingSection && upcomingContainer && upcomingTrips.length > 0) {
            upcomingSection.classList.remove('hidden');
            renderTrips(upcomingTrips, upcomingContainer, { isUpcoming: true });
        }

        // 持ち物リストをレンダリング
        if (travelData.packingList && Array.isArray(travelData.packingList.categories) && travelData.packingList.categories.length > 0) {
            renderPackingList(travelData.packingList);
        }

        // 過去の旅行リストをレンダリング
        renderTrips(trips, container, { isUpcoming: false });
    } catch (error) {
        console.error('Error loading travel data:', error);
        if (container) {
            container.innerHTML = `<li class="text-red-500 p-4 border border-red-200 rounded-lg bg-red-50">旅行データを読み込めませんでした。</li>`;
        }
    }
});

/**
 * 合計日数を表示
 */
function renderTotalDays(totalDays) {
    const element = document.getElementById('total-days');
    if (element) {
        element.textContent = `Total: ${totalDays} days`;
    }
}

/**
 * 日付をフォーマット
 */
function formatDate(dateStr) {
    return dateStr.replace(/-/g, '/');
}

/**
 * 旅行リストをレンダリング
 */
function renderTrips(trips, container = document.getElementById('trips-container'), { isUpcoming = false } = {}) {
    if (!container) return;

    if (trips.length === 0) {
        container.innerHTML = `<li class="text-gray-500 text-center py-8">旅行記録がありません。</li>`;
        return;
    }

    const cardClass = isUpcoming
        ? 'mb-6 border border-blue-200 rounded-lg p-4 card-hover bg-blue-50/20'
        : 'mb-6 border border-gray-200 rounded-lg p-4 card-hover bg-white';

    const badgeHtml = isUpcoming
        ? `<span class="inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 mr-2">予定 / Upcoming</span>`
        : '';

    container.innerHTML = trips.map(trip => {
        const countryNames = trip.countries.map(c => {
            return c.nameEn ? `${c.name} / ${c.nameEn}` : c.name;
        }).join('、');
        const countriesHtml = trip.countries.length === 1
            ? renderSingleCountryCities(trip.countries[0])
            : renderMultipleCountries(trip.countries);

        const storyHtml = trip.story ? `
            <div class="mt-3 ml-4 mb-3 border border-gray-100 rounded-md p-3 bg-gray-50 shadow-xs">
                <p class="text-sm text-gray-600 leading-relaxed whitespace-pre-line">${escapeHtml(trip.story)}</p>
            </div>
        ` : '';

        return `
            <li class="${cardClass}">
                <div class="mb-2">
                    <div class="flex items-center flex-wrap gap-y-1 mb-1">
                        ${badgeHtml}
                        <span class="text-xs text-gray-500 whitespace-nowrap">
                            ${escapeHtml(formatDate(trip.startDate))} - ${escapeHtml(formatDate(trip.endDate))} (${trip.days} days)
                        </span>
                    </div>
                    <h3 class="text-lg font-medium text-gray-800">${escapeHtml(countryNames)}</h3>
                </div>
                ${storyHtml}
                ${countriesHtml}
            </li>
        `;
    }).join('');
}

/**
 * 都市の表示名を生成
 */
function formatCityName(city) {
    if (typeof city === 'string') {
        return escapeHtml(city);
    }
    const baseName = city.nameEn
        ? `${escapeHtml(city.name)} / ${escapeHtml(city.nameEn)}`
        : escapeHtml(city.name);
    const datesHtml = city.dates
        ? ` <span class="text-xs text-gray-400 ml-1">(${escapeHtml(city.dates)})</span>`
        : '';
    const guideHtml = city.guide
        ? ` <a href="${escapeHtml(city.guide)}" class="inline-flex items-center gap-0.5 ml-1.5 px-2 py-0.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200/70 rounded-full transition-colors align-middle">${escapeHtml(city.guideLabel || '旅行ガイド')}<span aria-hidden="true">→</span></a>`
        : '';
    return `${baseName}${datesHtml}${guideHtml}`;
}

/**
 * 単一国の都市リストをレンダリング
 */
function renderSingleCountryCities(country) {
    return `
        <ul class="list-disc list-inside pl-1 text-sm text-gray-600 leading-relaxed space-y-1">
            ${country.cities.map(city => `<li>${formatCityName(city)}</li>`).join('')}
        </ul>
    `;
}

/**
 * 複数国をレンダリング
 */
function renderMultipleCountries(countries) {
    return `
        <div>
            ${countries.map(country => {
                const displayName = country.nameEn
                    ? `${escapeHtml(country.name)} / ${escapeHtml(country.nameEn)}`
                    : escapeHtml(country.name);
                return `
                    <h4 class="text-md font-medium text-gray-700 mt-3 mb-1">${displayName}</h4>
                    <ul class="list-disc list-inside pl-1 text-sm text-gray-600 leading-relaxed space-y-1">
                        ${country.cities.map(city => `<li>${formatCityName(city)}</li>`).join('')}
                    </ul>
                `;
            }).join('')}
        </div>
    `;
}



const PACKING_STORAGE_KEY = 'travel-packing-checked';

/**
 * 持ち物リストをレンダリング
 */
function renderPackingList(packingList) {
    const section = document.getElementById('packing-section');
    const container = document.getElementById('packing-list-container');
    const updatedEl = document.getElementById('packing-updated');
    const progressEl = document.getElementById('packing-progress');
    const resetBtn = document.getElementById('packing-reset-btn');
    if (!section || !container) return;

    section.classList.remove('hidden');

    if (updatedEl && packingList.updatedAt) {
        updatedEl.textContent = `Updated: ${formatDate(packingList.updatedAt)}`;
    }

    const loadChecked = () => {
        try {
            const raw = localStorage.getItem(PACKING_STORAGE_KEY);
            return new Set(raw ? JSON.parse(raw) : []);
        } catch {
            return new Set();
        }
    };

    const saveChecked = (checkedSet) => {
        try {
            localStorage.setItem(PACKING_STORAGE_KEY, JSON.stringify([...checkedSet]));
        } catch {
            // localStorage が使えない環境では無視
        }
    };

    let checkedSet = loadChecked();
    const allItems = packingList.categories.flatMap(cat => cat.items);

    const updateProgress = () => {
        if (!progressEl) return;
        const checkedCount = allItems.filter(item => checkedSet.has(item)).length;
        const totalCount = allItems.length;
        progressEl.textContent = `${checkedCount} / ${totalCount}`;
        if (checkedCount === totalCount && totalCount > 0) {
            progressEl.className = 'text-xs font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-700';
        } else {
            progressEl.className = 'text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600';
        }
    };

    const render = () => {
        container.innerHTML = packingList.categories.map(category => {
            const title = category.nameEn
                ? `${escapeHtml(category.name)} / ${escapeHtml(category.nameEn)}`
                : escapeHtml(category.name);
            const itemsHtml = category.items.map(item => {
                const isChecked = checkedSet.has(item);
                const textClass = isChecked ? 'line-through text-gray-400' : 'text-gray-700';
                return `
                    <li>
                        <label class="flex items-start gap-2 cursor-pointer py-0.5 hover:text-gray-900">
                            <input type="checkbox" data-packing-item="${escapeHtml(item)}" ${isChecked ? 'checked' : ''} class="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 shrink-0">
                            <span class="text-sm leading-relaxed ${textClass}">${escapeHtml(item)}</span>
                        </label>
                    </li>
                `;
            }).join('');

            return `
                <div class="border border-gray-100 rounded-md p-3 bg-gray-50/70">
                    <h3 class="text-sm font-semibold text-gray-700 mb-2 pb-1 border-b border-gray-200/70">${title}</h3>
                    <ul class="space-y-1">
                        ${itemsHtml}
                    </ul>
                </div>
            `;
        }).join('');
        updateProgress();
    };

    container.addEventListener('change', (event) => {
        const checkbox = event.target.closest('input[type="checkbox"][data-packing-item]');
        if (!checkbox) return;
        const item = checkbox.getAttribute('data-packing-item');
        if (checkbox.checked) {
            checkedSet.add(item);
        } else {
            checkedSet.delete(item);
        }
        saveChecked(checkedSet);
        const labelText = checkbox.nextElementSibling;
        if (labelText) {
            labelText.classList.toggle('line-through', checkbox.checked);
            labelText.classList.toggle('text-gray-400', checkbox.checked);
            labelText.classList.toggle('text-gray-700', !checkbox.checked);
        }
        updateProgress();
    });

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            checkedSet = new Set();
            saveChecked(checkedSet);
            render();
        });
    }

    render();
}

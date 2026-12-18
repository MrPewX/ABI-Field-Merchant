(function () {
  "use strict";

  const DATA = window.MERCHANT_DATA;
  if (!DATA) {
    console.error("MERCHANT_DATA not loaded.");
    return;
  }

  const RARITY_LABELS = {
    1: "Common",
    2: "Uncommon",
    3: "Rare",
    4: "Epic",
    5: "Legendary",
    6: "Mythic"
  };

  const ICON_PLAY = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"></path><circle cx="12" cy="12" r="10"></circle></svg>`;
  const ICON_DROP = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 8v8"></path><path d="m8 12 4 4 4-4"></path></svg>`;
  const ICON_VOL_ON = `<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path><path d="M16 9a5 5 0 0 1 0 6"></path><path d="M19.364 18.364a9 9 0 0 0 0-12.728"></path>`;
  const ICON_VOL_OFF = `<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path><line x1="22" x2="16" y1="9" y2="15"></line><line x1="16" x2="22" y1="9" y2="15"></line>`;

  const state = {
    search: "",
    map: "all",
    size: "all",
    allowRotation: true,
    cargoType: "all",
    cargoPrice: "all",
    rarity: "all",
    category: "all",
    sort: "price_desc",
    selectedSoundId: null,
    selectedItemId: null,
    volume: 0.7
  };

  // DOM references
  const audioEl = document.getElementById("audio-player");
  const elSearch = document.getElementById("filter-search");
  const elMap = document.getElementById("filter-map");
  const elSizeGrid = document.getElementById("size-grid");
  const elRotation = document.getElementById("filter-rotation");
  const elCargoType = document.getElementById("filter-cargo-type");
  const elCargoPrice = document.getElementById("filter-cargo-price");
  const elRarity = document.getElementById("filter-rarity");
  const elCategory = document.getElementById("filter-category");
  const elSort = document.getElementById("filter-sort");
  const elReset = document.getElementById("btn-reset");
  const elHowtoToggle = document.getElementById("howto-toggle");
  const elHowtoPanel = document.getElementById("howto-panel");
  const elSoundsCount = document.getElementById("sounds-count");
  const elItemsTotal = document.getElementById("items-total");
  const elVolumeSlider = document.getElementById("volume-slider");
  const elVolumeLabel = document.getElementById("volume-label");
  const elVolumeIcon = document.getElementById("volume-icon");
  const elClearSound = document.getElementById("btn-clear-sound");
  const elSoundsGrid = document.getElementById("sounds-grid");
  const elSoundsEmpty = document.getElementById("sounds-empty");

  // Right Group Panel DOM
  const elGroupBackdrop = document.getElementById("group-backdrop");
  const elGroupPanel = document.getElementById("group-panel");
  const elGroupTitle = document.getElementById("group-panel-title");
  const elGroupCount = document.getElementById("group-panel-count");
  const elGroupAudio = document.getElementById("group-panel-audio");
  const elGroupList = document.getElementById("group-list");
  const elCloseGroup = document.getElementById("btn-close-group");

  // Detail Modal DOM
  const elModal = document.getElementById("item-modal");
  const elModalName = document.getElementById("modal-item-name");
  const elModalBody = document.getElementById("modal-body");
  const elCloseModal = document.getElementById("btn-close-modal");

  let activePlayBtn = null;
  let lastCargoMap = new Map();
  const nf = new Intl.NumberFormat("en-US");

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNumber(val) {
    return nf.format(val || 0);
  }

  function renderMiniSizeGrid(size) {
    const [cols, rows] = size;
    let dots = "";
    for (let i = 0; i < cols * rows; i++) {
      dots += `<span class="mini-size-dot"></span>`;
    }
    return `<div class="mini-size-grid" style="grid-template-columns:repeat(${cols},auto)" title="${cols}x${rows}">${dots}</div>`;
  }

  function clearPlayingIndicator() {
    if (activePlayBtn) {
      activePlayBtn.classList.remove("playing");
      activePlayBtn = null;
    }
  }

  function playAudio(src, triggerBtn) {
    if (!src) return;
    clearPlayingIndicator();
    audioEl.src = src;
    audioEl.volume = state.volume;
    if (triggerBtn) {
      triggerBtn.classList.add("playing");
      activePlayBtn = triggerBtn;
    }
    audioEl.play().catch(function (err) {
      console.error("Audio playback failed:", err);
      clearPlayingIndicator();
    });
  }

  audioEl.addEventListener("ended", clearPlayingIndicator);

  // Derived metadata
  const itemsById = new Map(DATA.items.map(i => [i.id, i]));
  const soundsById = new Map(DATA.sounds.map(s => [s.id, s]));
  const typesById = new Map(DATA.types.map(t => [t.id, t.name]));
  const profilesById = new Map(DATA.profiles.map(p => [p.id, p]));

  const mapOptions = (function () {
    const list = [];
    DATA.profiles.forEach(profile => {
      if (!profile.maps) return;
      profile.maps.forEach(m => {
        if (m.mapName.includes("Distorted") || m.mode.includes("Distorted")) return;
        let modeLabel = m.mode;
        if (modeLabel.toLowerCase() === "infection") modeLabel = "Infected";
        else if (modeLabel === "SevereInfection") modeLabel = "Deep Infected";
        const label = `${m.mapName} ${modeLabel}`;
        if (!list.some(item => item.id === label)) {
          list.push({ id: label, name: label, profileId: profile.id });
        }
      });
    });
    return list.sort((a, b) => a.name.localeCompare(b.name));
  })();

  const sizeOptions = (function () {
    const set = new Set();
    DATA.items.forEach(i => set.add(`${i.size[0]}x${i.size[1]}`));
    return Array.from(set).sort((a, b) => {
      const [aw, ah] = a.split("x").map(Number);
      const [bw, bh] = b.split("x").map(Number);
      return aw * ah === bw * bh ? aw - bw : aw * ah - bw * bh;
    });
  })();

  const cargoPrices = Array.from(new Set(DATA.pools.map(p => p.price))).sort((a, b) => a - b);

  const categories = (function () {
    const map = new Map();
    DATA.items.forEach(i => {
      if (!map.has(i.category)) map.set(i.category, i.categoryName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  })();

  function getSelectedProfileId() {
    if (state.map === "all") return 0;
    const found = mapOptions.find(m => m.id === state.map);
    return found ? found.profileId : 0;
  }

  function buildCargoMap(profileId) {
    const map = new Map();
    const pools = profileId > 0 ? DATA.pools.filter(p => p.profile === profileId) : DATA.pools;
    pools.forEach(pool => {
      const typeName = typesById.get(pool.typeId);
      if (!typeName || !pool.items) return;
      pool.items.forEach(entry => {
        if (entry.weight <= 0) return;
        if (!map.has(entry.id)) map.set(entry.id, []);
        const list = map.get(entry.id);
        if (!list.some(c => c.name === typeName && c.price === pool.price)) {
          list.push({ name: typeName, price: pool.price });
        }
      });
    });
    map.forEach(list => list.sort((a, b) => a.price - b.price));
    return map;
  }

  function buildDropRateMap(profileId) {
    const rates = new Map();
    if (profileId <= 0) return rates;
    const profile = profilesById.get(profileId);
    const groupWeightTotal = (profile && profile.groupWeightTotal) || 0;
    const pools = DATA.pools.filter(p => p.profile === profileId);
    pools.forEach(pool => {
      if (!pool.items || !pool.weightTotal) return;
      const poolShare = groupWeightTotal > 0 ? pool.weight / groupWeightTotal : 1;
      pool.items.forEach(entry => {
        if (entry.weight <= 0) return;
        const p = poolShare * (entry.weight / pool.weightTotal);
        rates.set(entry.id, (rates.get(entry.id) || 0) + p);
      });
    });
    return rates;
  }

  // Populate static filter controls
  function initControls() {
    mapOptions.forEach(opt => {
      const o = document.createElement("option");
      o.value = opt.id;
      o.textContent = opt.name;
      elMap.appendChild(o);
    });

    sizeOptions.forEach(sz => {
      const [cols, rows] = sz.split("x").map(Number);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "size-btn";
      btn.dataset.size = sz;
      btn.title = sz;
      let cells = "";
      for (let i = 0; i < cols * rows; i++) {
        cells += `<div class="size-cell"></div>`;
      }
      btn.innerHTML = `<div class="size-cells" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div><span class="size-caption">${sz}</span>`;
      btn.addEventListener("click", () => {
        state.size = state.size === sz ? "all" : sz;
        updateSizeButtons();
        render();
      });
      elSizeGrid.appendChild(btn);
    });

    DATA.types.forEach(t => {
      const o = document.createElement("option");
      o.value = t.name;
      o.textContent = t.name;
      elCargoType.appendChild(o);
    });

    cargoPrices.forEach(price => {
      const o = document.createElement("option");
      o.value = String(price);
      o.textContent = formatNumber(price);
      elCargoPrice.appendChild(o);
    });

    categories.forEach(c => {
      const o = document.createElement("option");
      o.value = String(c.id);
      o.textContent = c.name;
      elCategory.appendChild(o);
    });
  }

  function updateSizeButtons() {
    elSizeGrid.querySelectorAll(".size-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.size === state.size);
    });
  }

  function updateSortOptions(profileId) {
    const existing = elSort.querySelector('option[value="prob_desc"]');
    if (profileId > 0 && !existing) {
      const o = document.createElement("option");
      o.value = "prob_desc";
      o.textContent = "Drop Rate: High to Low";
      elSort.appendChild(o);
    } else if (profileId === 0 && existing) {
      if (state.sort === "prob_desc") {
        state.sort = "price_desc";
        elSort.value = "price_desc";
      }
      existing.remove();
    }
  }

  function syncVolumeUI(v) {
    const pct = Math.round(v * 100);
    audioEl.volume = v;
    elVolumeLabel.textContent = `${pct}%`;
    elVolumeSlider.style.setProperty("--vol-pct", `${pct}%`);
    elVolumeIcon.innerHTML = v === 0 ? ICON_VOL_OFF : ICON_VOL_ON;
    elVolumeIcon.classList.toggle("muted", v === 0);
  }

  function openItemModal(itemId) {
    const item = itemsById.get(itemId);
    if (!item) return;
    state.selectedItemId = itemId;

    const rarityName = RARITY_LABELS[item.rarity] || "Unknown";
    const cargos = lastCargoMap.get(item.id) || [];

    elModalName.textContent = item.name;
    elModalName.title = item.name;

    const describeHtml = item.describe
      ? `<p class="modal-describe">${escapeHtml(item.describe)}</p>`
      : "";

    const sourcesHtml = cargos.length
      ? `<div class="modal-sources">` +
        `<div class="modal-sources-title">Sources</div>` +
        `<ul class="modal-sources-list custom-scrollbar">` +
        cargos
          .map(
            c =>
              `<li class="modal-source-row">` +
              `<span class="modal-source-name" title="${escapeHtml(c.name)}">${escapeHtml(c.name)}</span>` +
              `<span class="modal-source-price">${formatNumber(c.price)}</span>` +
              `</li>`
          )
          .join("") +
        `</ul>` +
        `</div>`
      : `<div class="modal-sources"><div class="modal-sources-title">Sources</div><p class="modal-describe">No cargo sources listed for the selected filter.</p></div>`;

    const pickupBtn = item.pickupFile
      ? `<button type="button" class="sound-btn modal-sound-btn" data-audio="${escapeHtml(item.pickupFile)}" title="Play Pickup Sound">${ICON_PLAY} Pick up</button>`
      : "";
    const dropBtn = item.dropFile
      ? `<button type="button" class="sound-btn modal-sound-btn" data-audio="${escapeHtml(item.dropFile)}" title="Play Drop Sound">${ICON_DROP} Drop</button>`
      : "";

    elModalBody.innerHTML =
      `<div class="modal-hero">` +
      `<div class="modal-icon-box rarity-bg-${item.rarity}">` +
      `<img src="${escapeHtml(item.localIcon)}" alt="${escapeHtml(item.name)}" />` +
      `</div>` +
      `<div class="modal-hero-meta">` +
      `<div class="modal-meta-left">` +
      `<span class="modal-rarity rarity-text-${item.rarity}">${rarityName}</span>` +
      `<span class="modal-category">${escapeHtml(item.categoryName)}</span>` +
      `</div>` +
      `<div class="modal-size-badge">` +
      renderMiniSizeGrid(item.size) +
      `<span class="modal-size-text">${item.size[0]}x${item.size[1]}</span>` +
      `</div>` +
      `</div>` +
      `</div>` +
      describeHtml +
      `<div class="modal-price-row">` +
      `<span class="modal-price-label">Contact Price</span>` +
      `<span class="modal-price-value">${formatNumber(item.contactPrice)}</span>` +
      `</div>` +
      sourcesHtml +
      `<div class="modal-actions">${pickupBtn}${dropBtn}</div>`;

    elModal.hidden = false;
  }

  function closeItemModal() {
    state.selectedItemId = null;
    elModal.hidden = true;
  }

  function closeGroupPanel() {
    state.selectedSoundId = null;
    render();
  }

  function renderGroupPanel(selectedGroup, profileId) {
    if (!selectedGroup) {
      elGroupPanel.hidden = true;
      elGroupBackdrop.hidden = true;
      return;
    }

    elGroupPanel.hidden = false;
    elGroupBackdrop.hidden = false;
    elGroupTitle.textContent = `Group ${selectedGroup.soundId}`;
    const count = selectedGroup.items.length;
    elGroupCount.textContent = `${count} ${count === 1 ? "item" : "items"}`;

    const pickupBtn = selectedGroup.pickupFile
      ? `<button type="button" class="sound-btn" data-audio="${escapeHtml(selectedGroup.pickupFile)}" title="Play Pickup">${ICON_PLAY} Pick up</button>`
      : "";
    const dropBtn = selectedGroup.dropFile
      ? `<button type="button" class="sound-btn" data-audio="${escapeHtml(selectedGroup.dropFile)}" title="Play Drop">${ICON_DROP} Drop</button>`
      : "";
    elGroupAudio.innerHTML = pickupBtn + dropBtn;

    const dropRates = state.sort === "prob_desc" ? buildDropRateMap(profileId) : null;
    const sorted = selectedGroup.items.slice().sort((a, b) => {
      if (state.sort === "price_desc") return b.contactPrice - a.contactPrice;
      if (state.sort === "price_asc") return a.contactPrice - b.contactPrice;
      if (state.sort === "rarity_desc") return b.rarity - a.rarity;
      if (state.sort === "rarity_asc") return a.rarity - b.rarity;
      if (state.sort === "prob_desc" && dropRates) {
        return (dropRates.get(b.id) || 0) - (dropRates.get(a.id) || 0);
      }
      return 0;
    });

    elGroupList.innerHTML = sorted
      .map(
        item =>
          `<button type="button" class="group-item-row" data-item-id="${item.id}" title="${escapeHtml(item.name)}">` +
          `<div class="group-item-thumb rarity-bg-${item.rarity}">` +
          `<img src="${escapeHtml(item.localIcon)}" alt="${escapeHtml(item.name)}" loading="lazy" />` +
          `</div>` +
          `<div class="group-item-info">` +
          `<span class="group-item-name">${escapeHtml(item.name)}</span>` +
          `<span class="group-item-price">${formatNumber(item.contactPrice)}</span>` +
          `</div>` +
          renderMiniSizeGrid(item.size) +
          `</button>`
      )
      .join("");
  }

  function render() {
    const profileId = getSelectedProfileId();
    updateSortOptions(profileId);
    const cargoMap = buildCargoMap(profileId);
    lastCargoMap = cargoMap;

    // Filter items
    let filtered = DATA.items.slice();
    if (profileId > 0) {
      filtered = filtered.filter(item => cargoMap.has(item.id));
    }
    if (state.rarity !== "all") {
      const r = Number(state.rarity);
      filtered = filtered.filter(item => item.rarity === r);
    }
    if (state.category !== "all") {
      const c = Number(state.category);
      filtered = filtered.filter(item => item.category === c);
    }
    if (state.size !== "all") {
      const [tw, th] = state.size.split("x").map(Number);
      filtered = filtered.filter(item => {
        const [iw, ih] = item.size;
        return (iw === tw && ih === th) || (state.allowRotation && iw === th && ih === tw);
      });
    }
    if (state.cargoPrice !== "all") {
      const p = Number(state.cargoPrice);
      filtered = filtered.filter(item => (cargoMap.get(item.id) || []).some(c => c.price === p));
    }
    if (state.cargoType !== "all") {
      filtered = filtered.filter(item => (cargoMap.get(item.id) || []).some(c => c.name === state.cargoType));
    }
    if (state.search) {
      const q = state.search.toLowerCase();
      filtered = filtered.filter(
        item => item.name.toLowerCase().includes(q) || item.describe.toLowerCase().includes(q)
      );
    }

    // Group sounds
    const soundGroupsMap = new Map();
    filtered.forEach(item => {
      if (!soundGroupsMap.has(item.soundId)) soundGroupsMap.set(item.soundId, []);
      soundGroupsMap.get(item.soundId).push(item);
    });

    const soundGroups = Array.from(soundGroupsMap.entries())
      .map(([soundId, items]) => {
        const sound = soundsById.get(soundId);
        const sortedItems = items.slice().sort((a, b) => b.rarity - a.rarity);
        return {
          soundId,
          pickupFile: (sound && sound.pickupFile) || sortedItems[0].pickupFile,
          dropFile: (sound && sound.dropFile) || sortedItems[0].dropFile,
          items: sortedItems
        };
      })
      .sort((a, b) => a.soundId - b.soundId);

    // Ensure selectedSoundId still exists in filtered groups
    let selectedGroup = null;
    if (state.selectedSoundId !== null) {
      selectedGroup = soundGroups.find(g => g.soundId === state.selectedSoundId) || null;
      if (!selectedGroup) {
        state.selectedSoundId = null;
      }
    }

    // Render sounds grid
    elSoundsCount.textContent = `(${soundGroups.length})`;
    elItemsTotal.textContent = `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;
    elClearSound.hidden = selectedGroup === null;
    elSoundsEmpty.hidden = soundGroups.length > 0;
    elSoundsGrid.innerHTML = soundGroups
      .map(group => {
        const isSelected = state.selectedSoundId === group.soundId;
        const maxThumbs = group.items.length > 5 ? 4 : 5;
        const thumbsHtml = group.items
          .slice(0, maxThumbs)
          .map(
            it =>
              `<div class="sound-thumb rarity-bg-${it.rarity}" title="${escapeHtml(it.name)}">` +
              `<img src="${escapeHtml(it.localIcon)}" alt="${escapeHtml(it.name)}" loading="lazy" />` +
              `</div>`
          )
          .join("");
        const moreHtml =
          group.items.length > 5 ? `<div class="sound-more">+${group.items.length - 4}</div>` : "";
        const pickupBtn = group.pickupFile
          ? `<button type="button" class="sound-btn" data-audio="${escapeHtml(group.pickupFile)}" title="Play Pickup">${ICON_PLAY} Pick up</button>`
          : "";
        const dropBtn = group.dropFile
          ? `<button type="button" class="sound-btn" data-audio="${escapeHtml(group.dropFile)}" title="Play Drop">${ICON_DROP} Drop</button>`
          : "";

        return (
          `<div class="sound-card${isSelected ? " selected" : ""}" data-sound-id="${group.soundId}">` +
          `<div class="sound-card-top">` +
          `<span class="sound-id">ID: ${group.soundId}</span>` +
          `<div class="sound-actions">${pickupBtn}${dropBtn}</div>` +
          `</div>` +
          `<div class="sound-thumbs">${thumbsHtml}${moreHtml}</div>` +
          `</div>`
        );
      })
      .join("");

    // Render right-hand group items drawer
    renderGroupPanel(selectedGroup, profileId);
  }

  // Filter event listeners
  elSearch.addEventListener("input", e => {
    state.search = e.target.value;
    render();
  });

  elMap.addEventListener("change", e => {
    state.map = e.target.value;
    render();
  });

  elRotation.addEventListener("change", e => {
    state.allowRotation = e.target.checked;
    render();
  });

  elCargoType.addEventListener("change", e => {
    state.cargoType = e.target.value;
    render();
  });

  elCargoPrice.addEventListener("change", e => {
    state.cargoPrice = e.target.value;
    render();
  });

  elRarity.addEventListener("change", e => {
    state.rarity = e.target.value;
    render();
  });

  elCategory.addEventListener("change", e => {
    state.category = e.target.value;
    render();
  });

  elSort.addEventListener("change", e => {
    state.sort = e.target.value;
    render();
  });

  elReset.addEventListener("click", () => {
    state.search = "";
    state.map = "all";
    state.size = "all";
    state.allowRotation = true;
    state.cargoType = "all";
    state.cargoPrice = "all";
    state.rarity = "all";
    state.category = "all";
    state.sort = "price_desc";
    state.selectedSoundId = null;

    elSearch.value = "";
    elMap.value = "all";
    elRotation.checked = true;
    elCargoType.value = "all";
    elCargoPrice.value = "all";
    elRarity.value = "all";
    elCategory.value = "all";
    elSort.value = "price_desc";
    updateSizeButtons();
    closeItemModal();
    render();
  });

  elHowtoToggle.addEventListener("click", () => {
    const expanded = elHowtoToggle.getAttribute("aria-expanded") === "true";
    elHowtoToggle.setAttribute("aria-expanded", String(!expanded));
    elHowtoPanel.hidden = expanded;
  });

  elVolumeSlider.addEventListener("input", e => {
    const v = parseFloat(e.target.value);
    state.volume = v;
    syncVolumeUI(v);
  });

  elClearSound.addEventListener("click", closeGroupPanel);
  elCloseGroup.addEventListener("click", closeGroupPanel);
  elGroupBackdrop.addEventListener("click", closeGroupPanel);

  // Sound grid interactions
  elSoundsGrid.addEventListener("click", e => {
    const audioBtn = e.target.closest("[data-audio]");
    if (audioBtn) {
      e.stopPropagation();
      playAudio(audioBtn.dataset.audio, audioBtn);
      return;
    }
    const card = e.target.closest(".sound-card");
    if (card) {
      const id = Number(card.dataset.soundId);
      state.selectedSoundId = state.selectedSoundId === id ? null : id;
      render();
    }
  });

  // Right group panel interactions
  elGroupAudio.addEventListener("click", e => {
    const audioBtn = e.target.closest("[data-audio]");
    if (audioBtn) {
      e.stopPropagation();
      playAudio(audioBtn.dataset.audio, audioBtn);
    }
  });

  elGroupList.addEventListener("click", e => {
    const row = e.target.closest("[data-item-id]");
    if (row) {
      openItemModal(Number(row.dataset.itemId));
    }
  });

  // Detail modal interactions
  elCloseModal.addEventListener("click", closeItemModal);
  elModal.addEventListener("click", e => {
    if (e.target === elModal) {
      closeItemModal();
      return;
    }
    const audioBtn = e.target.closest("[data-audio]");
    if (audioBtn) {
      e.stopPropagation();
      playAudio(audioBtn.dataset.audio, audioBtn);
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (!elModal.hidden) {
        closeItemModal();
      } else if (state.selectedSoundId !== null) {
        closeGroupPanel();
      }
    }
  });

  initControls();
  syncVolumeUI(state.volume);
  render();
})();

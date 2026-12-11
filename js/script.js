// APPLICATION STATE

let loot = [];
let partySize = 1;
let showSplit = false;

const studentId = "ananyaSharma";
const serverURL = "https://goldtop.hopto.org";
const storageKey = "dungeonLootState";


// PAGE ELEMENTS AND FEEDBACK

function byId(id) {
    return document.getElementById(id);
}

const partyInput = byId("partySize");
const nameInput = byId("lootName");
const valueInput = byId("lootValue");
const quantityInput = byId("lootQuantity");
const lootList = byId("lootList");
const serverMessage = byId("serverMessage");

function displayMessage(element, message, type) {
    element.textContent = message;
    element.className = type;
}


// VALIDATION

function isValidWholeNumber(number) {
    return Number.isSafeInteger(number) && number >= 1;
}

function isValidValue(value) {
    if (!Number.isFinite(value) || value <= 0) {
        return false;
    }

    const cents = Math.round(value * 100);
    return Number.isSafeInteger(cents) && cents / 100 === value;
}

function isValidLootItem(item) {
    return item !== null &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.name === "string" &&
        item.name.trim() !== "" &&
        isValidValue(item.value) &&
        isValidWholeNumber(item.quantity);
}

// Used for both localStorage and server loads.
function isValidState(state) {
    if (state === null ||
        typeof state !== "object" ||
        Array.isArray(state) ||
        !Array.isArray(state.loot) ||
        !isValidWholeNumber(state.partySize)) {
        return false;
    }

    const names = new Set();

    for (const item of state.loot) {
        if (!isValidLootItem(item)) {
            return false;
        }

        const name = item.name.trim().toLowerCase();

        if (names.has(name)) {
            return false;
        }

        names.add(name);
    }

    return true;
}


// LOCAL STORAGE

function saveState() {
    const state = { loot, partySize };

    try {
        localStorage.setItem(storageKey, JSON.stringify(state));
        byId("storageMessage").textContent = "";
        return true;
    } catch {
        displayMessage(
            byId("storageMessage"),
            "Unable to save data locally.",
            "error"
        );
        return false;
    }
}

function restoreState() {
    try {
        const savedData = localStorage.getItem(storageKey);

        if (savedData === null) {
            return;
        }

        const state = JSON.parse(savedData);

        if (!isValidState(state)) {
            displayMessage(
                byId("storageMessage"),
                "Saved local data is invalid.",
                "error"
            );
            return;
        }

        loot = state.loot;
        partySize = state.partySize;
        partyInput.value = partySize;
    } catch {
        displayMessage(
            byId("storageMessage"),
            "Unable to restore local data.",
            "error"
        );
    }
}


// DISPLAY INVENTORY AND CALCULATE SHARES

function updateUI() {
    lootList.replaceChildren();

    let totalCents = 0;

    loot.forEach(function (item, index) {
        const unitCents = Math.round(item.value * 100);
        const itemTotal = unitCents * item.quantity;
        totalCents += itemTotal;

        const row = document.createElement("li");
        const label = document.createElement("span");

        label.textContent =
            item.name + " x " + item.quantity + " — " +
            (itemTotal / 100).toFixed(2) + " gold";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.setAttribute("aria-label", "Remove " + item.name);

        removeButton.addEventListener("click", function () {
            removeLoot(index);
        });

        row.append(label, removeButton);
        lootList.appendChild(row);
    });

    const total = (totalCents / 100).toFixed(2);
    const shareCents = Math.floor(totalCents / partySize);
    const remainingCents = totalCents % partySize;

    byId("totalValue").textContent = total;
    byId("splitTotal").textContent = total;
    byId("perMember").textContent = (shareCents / 100).toFixed(2);
    byId("remainder").textContent = (remainingCents / 100).toFixed(2);

    byId("emptyMessage").hidden = loot.length !== 0;
    byId("splitLoot").disabled = loot.length === 0;
    byId("splitResults").hidden = !showSplit || loot.length === 0;
}


// ADD AND REMOVE LOOT

function addLoot() {
    const name = nameInput.value.trim();
    const value = Number(valueInput.value);
    const quantity = Number(quantityInput.value);
    const message = byId("lootMessage");

    if (name === "") {
        displayMessage(message, "Please enter an item name.", "error");
        return;
    }

    if (!isValidValue(value)) {
        displayMessage(
            message,
            "Enter a positive value with up to two decimal places.",
            "error"
        );
        return;
    }

    if (!isValidWholeNumber(quantity)) {
        displayMessage(
            message,
            "Quantity must be a whole number of at least 1.",
            "error"
        );
        return;
    }

    const duplicate = loot.some(function (item) {
        return item.name.trim().toLowerCase() === name.toLowerCase();
    });

    if (duplicate) {
        displayMessage(message, "This item already exists.", "error");
        return;
    }

    loot.push({ name, value, quantity });
    saveState();
    updateUI();

    nameInput.value = "";
    valueInput.value = "";
    quantityInput.value = "1";

    byId("resetMessage").textContent = "";
    serverMessage.textContent = "";

    displayMessage(message, "Loot added successfully.", "success");
}

function removeLoot(index) {
    loot.splice(index, 1);

    if (loot.length === 0) {
        showSplit = false;
    }

    saveState();
    updateUI();

    serverMessage.textContent = "";
    displayMessage(byId("lootMessage"), "Item removed successfully.", "success");
}


// PARTY SIZE, SPLITTING, AND RESET

function updatePartySize() {
    const newSize = Number(partyInput.value);

    if (!isValidWholeNumber(newSize)) {
        partyInput.value = partySize;
        displayMessage(
            byId("partyMessage"),
            "Party size must be a whole number of at least 1.",
            "error"
        );
        return;
    }

    partySize = newSize;
    saveState();
    updateUI();

    byId("partyMessage").textContent = "";
    serverMessage.textContent = "";
}

function splitLoot() {
    if (loot.length === 0) {
        displayMessage(byId("splitMessage"), "Add loot before splitting.", "error");
        return;
    }

    showSplit = true;
    byId("splitMessage").textContent = "";
    updateUI();
}

function resetAll() {
    loot = [];
    partySize = 1;
    showSplit = false;

    partyInput.value = "1";
    nameInput.value = "";
    valueInput.value = "";
    quantityInput.value = "1";

    for (const id of ["lootMessage", "partyMessage", "splitMessage", "serverMessage"]) {
        byId(id).textContent = "";
    }

    saveState();
    updateUI();

    displayMessage(byId("resetMessage"), "All local loot has been reset.", "success");
}


// READ A SERVER RESPONSE

async function readServerJSON(response) {
    if (response.status !== 200) {
        throw new Error("Server returned HTTP " + response.status + ".");
    }

    try {
        return await response.json();
    } catch {
        throw new Error("The server response contained invalid or missing JSON.");
    }
}



// SYNC TO SERVER

async function syncToServer() {
    const payload = {
        studentId: studentId,
        state: {
            loot: loot,
            partySize: partySize
        }
    };

    displayMessage(serverMessage, "Syncing to server...", "info");

    try {
        // Produces https://goldtop.hopto.org/save/ananyaSharma
        const response = await fetch(serverURL + "/save/" + studentId, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await readServerJSON(response);

        if (data?.status !== "saved" || data.studentId !== studentId) {
            throw new Error("Invalid server acknowledgment.");
        }

        displayMessage(
            serverMessage,
            "Loot successfully synced to server!",
            "success"
        );
    } catch (error) {
        displayMessage(
            serverMessage,
            "Unable to sync with the server. " + error.message,
            "error"
        );
    }
}


// VALIDATE AND APPLY SERVER DATA

function isValidServerResponse(data) {
    if (data === null ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        data.studentId !== studentId) {
        return false;
    }

    if (data.status === "empty") {
        return !Object.hasOwn(data, "state");
    }

    return data.status === "loaded" && isValidState(data.state);
}

function applyServerState(state) {
    // The entire state has passed validation before this function runs.
    loot = state.loot;
    partySize = state.partySize;
    partyInput.value = partySize;

    if (loot.length === 0) {
        showSplit = false;
    }

    const savedLocally = saveState();
    updateUI();

    for (const id of ["partyMessage", "lootMessage", "splitMessage", "resetMessage"]) {
        byId(id).textContent = "";
    }

    if (savedLocally) {
        displayMessage(
            serverMessage,
            "Loot successfully loaded from server!",
            "success"
        );
    } else {
        displayMessage(
            serverMessage,
            "Loot loaded, but local saving failed.",
            "error"
        );
    }
}


// LOAD FROM SERVER

async function loadFromServer() {
    displayMessage(serverMessage, "Loading from server...", "info");

    try {
        // Produces https://goldtop.hopto.org/load/ananyaSharma
        const response = await fetch(serverURL + "/load/" + studentId, {
            method: "GET",
            cache: "no-store"
        });

        const data = await readServerJSON(response);

        if (!isValidServerResponse(data)) {
            throw new Error("Invalid server data. Current loot was preserved.");
        }

        if (data.status === "empty") {
            displayMessage(
                serverMessage,
                "No saved data exists on the server.",
                "info"
            );
            return;
        }

        applyServerState(data.state);
    } catch (error) {
        displayMessage(
            serverMessage,
            "Unable to load from the server. " + error.message,
            "error"
        );
    }
}


// BUTTONS AND INITIAL PAGE LOAD

byId("addLoot").addEventListener("click", addLoot);
byId("splitLoot").addEventListener("click", splitLoot);
byId("resetAll").addEventListener("click", resetAll);
partyInput.addEventListener("change", updatePartySize);
byId("syncServer").addEventListener("click", syncToServer);
byId("loadServer").addEventListener("click", loadFromServer);

restoreState();
updateUI();

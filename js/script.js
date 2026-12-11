// APPLICATION STATE

let loot = [];
let partySize = 1;

// Controls visibility of split results
let showSplit = false;

// Phase 4 server information
const studentId = "ananyaSharma";
const serverURL = "https://goldtop.hopto.org";

// Local storage key
const storageKey = "dungeonLootState";


// DOM ELEMENTS

const partyInput = document.getElementById("partySize");

const nameInput = document.getElementById("lootName");
const valueInput = document.getElementById("lootValue");
const quantityInput = document.getElementById("lootQuantity");

const lootList = document.getElementById("lootList");
const emptyMessage = document.getElementById("emptyMessage");

const totalValue = document.getElementById("totalValue");
const splitTotal = document.getElementById("splitTotal");
const perMember = document.getElementById("perMember");
const remainder = document.getElementById("remainder");

const splitResults = document.getElementById("splitResults");

const partyMessage = document.getElementById("partyMessage");
const lootMessage = document.getElementById("lootMessage");
const splitMessage = document.getElementById("splitMessage");
const resetMessage = document.getElementById("resetMessage");
const storageMessage = document.getElementById("storageMessage");
const serverMessage = document.getElementById("serverMessage");

const addButton = document.getElementById("addLoot");
const splitButton = document.getElementById("splitLoot");
const resetButton = document.getElementById("resetAll");

const syncButton = document.getElementById("syncServer");
const loadButton = document.getElementById("loadServer");



// DISPLAY FEEDBACK

function displayMessage(element, message, type) {

    element.textContent = message;
    element.className = type;

}


// VALIDATION

// Check that a party size or quantity is valid
function isValidWholeNumber(number) {

    return Number.isSafeInteger(number) && number >= 1;

}


// Check that an item's value is positive
// and contains no more than two decimal places
function isValidValue(value) {

    return Number.isFinite(value) &&
           value > 0 &&
           Number.isSafeInteger(Math.round(value * 100)) &&
           Math.round(value * 100) / 100 === value;

}


// Validate one loot object
function isValidLootItem(item) {

    return item !== null &&
           typeof item === "object" &&
           !Array.isArray(item) &&
           typeof item.name === "string" &&
           item.name.trim() !== "" &&
           isValidValue(item.value) &&
           isValidWholeNumber(item.quantity);

}


// Validate the entire saved state
function isValidState(state) {

    // Check the state object
    if (state === null ||
        typeof state !== "object" ||
        Array.isArray(state)) {

        return false;

    }

    // Check the loot array
    if (!Array.isArray(state.loot)) {

        return false;

    }

    // Check party size
    if (!isValidWholeNumber(state.partySize)) {

        return false;

    }

    // Keep track of item names to prevent duplicates
    const names = new Set();

    // Check every item before accepting the state
    for (const item of state.loot) {

        if (!isValidLootItem(item)) {

            return false;

        }

        const itemName = item.name.trim().toLowerCase();

        if (names.has(itemName)) {

            return false;

        }

        names.add(itemName);

    }

    return true;

}


// ADD LOOT

function addLoot() {

    const name = nameInput.value.trim();
    const value = Number(valueInput.value);
    const quantity = Number(quantityInput.value);

    // Validate item name
    if (name === "") {

        displayMessage(
            lootMessage,
            "Please enter an item name.",
            "error"
        );

        return;

    }

    // Validate item value
    if (!isValidValue(value)) {

        displayMessage(
            lootMessage,
            "Enter a positive value with up to two decimal places.",
            "error"
        );

        return;

    }

    // Validate quantity
    if (!isValidWholeNumber(quantity)) {

        displayMessage(
            lootMessage,
            "Quantity must be a whole number of at least 1.",
            "error"
        );

        return;

    }

    // Prevent duplicate item names
    for (const item of loot) {

        if (item.name.trim().toLowerCase() === name.toLowerCase()) {

            displayMessage(
                lootMessage,
                "This item already exists.",
                "error"
            );

            return;

        }

    }

    // Mutate application state
    loot.push({
        name: name,
        value: value,
        quantity: quantity
    });

    // Save locally and render
    saveState();
    updateUI();

    // Clear input fields
    nameInput.value = "";
    valueInput.value = "";
    quantityInput.value = "1";

    displayMessage(
        lootMessage,
        "Loot added successfully.",
        "success"
    );

    resetMessage.textContent = "";
    serverMessage.textContent = "";

}


// REMOVE LOOT

function removeLoot(index) {

    loot.splice(index, 1);

    if (loot.length === 0) {

        showSplit = false;

    }

    saveState();
    updateUI();

    displayMessage(
        lootMessage,
        "Item removed successfully.",
        "success"
    );

    serverMessage.textContent = "";

}


// UPDATE PARTY SIZE

function updatePartySize() {

    const newSize = Number(partyInput.value);

    if (!isValidWholeNumber(newSize)) {

        displayMessage(
            partyMessage,
            "Party size must be a whole number of at least 1.",
            "error"
        );

        // Restore the previous valid value
        partyInput.value = partySize;

        return;

    }

    partySize = newSize;

    partyMessage.textContent = "";
    serverMessage.textContent = "";

    saveState();
    updateUI();

}


// SPLIT LOOT

function splitLoot() {

    if (loot.length === 0) {

        displayMessage(
            splitMessage,
            "Add loot before splitting.",
            "error"
        );

        return;

    }

    showSplit = true;

    splitMessage.textContent = "";

    updateUI();

}


// UPDATE USER INTERFACE

function updateUI() {

    // Clear previously displayed items
    lootList.replaceChildren();

    let totalCents = 0;

    // Render loot and calculate total
    for (let i = 0; i < loot.length; i++) {

        const item = loot[i];

        const itemCents = Math.round(item.value * 100);

        const itemTotal = itemCents * item.quantity;

        totalCents += itemTotal;

        const listItem = document.createElement("li");

        const itemText = document.createElement("span");

        itemText.textContent =
            `${item.name} x ${item.quantity} — ` +
            `${(itemTotal / 100).toFixed(2)} gold`;

        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.textContent = "Remove";

        removeButton.setAttribute(
            "aria-label",
            `Remove ${item.name}`
        );

        removeButton.addEventListener("click", function () {

            removeLoot(i);

        });

        listItem.appendChild(itemText);
        listItem.appendChild(removeButton);

        lootList.appendChild(listItem);

    }

    // Display total value
    totalValue.textContent = (totalCents / 100).toFixed(2);

    splitTotal.textContent = (totalCents / 100).toFixed(2);

    // Calculate individual shares
    const shareCents = Math.floor(totalCents / partySize);

    const remainingCents = totalCents % partySize;

    perMember.textContent = (shareCents / 100).toFixed(2);

    remainder.textContent = (remainingCents / 100).toFixed(2);

    // State-based visibility
    emptyMessage.hidden = loot.length !== 0;

    splitButton.disabled = loot.length === 0;

    splitResults.hidden = !showSplit || loot.length === 0;

}


// PHASE 3: SAVE TO LOCALSTORAGE

function saveState() {

    const state = {
        loot: loot,
        partySize: partySize
    };

    try {

        localStorage.setItem(
            storageKey,
            JSON.stringify(state)
        );

        storageMessage.textContent = "";

        return true;

    } catch (error) {

        displayMessage(
            storageMessage,
            "Unable to save data locally.",
            "error"
        );

        return false;

    }

}


// PHASE 3: RESTORE LOCAL STATE

function restoreState() {

    try {

        const savedData = localStorage.getItem(storageKey);

        if (savedData === null) {

            return;

        }

        const state = JSON.parse(savedData);

        // Validate before assigning
        if (!isValidState(state)) {

            displayMessage(
                storageMessage,
                "Saved local data is invalid.",
                "error"
            );

            return;

        }

        loot = state.loot;
        partySize = state.partySize;

        partyInput.value = partySize;

    } catch (error) {

        displayMessage(
            storageMessage,
            "Unable to restore local data.",
            "error"
        );

    }

}


// PHASE 3: RESET ALL

function resetAll() {

    loot = [];
    partySize = 1;
    showSplit = false;

    partyInput.value = "1";

    nameInput.value = "";
    valueInput.value = "";
    quantityInput.value = "1";

    lootMessage.textContent = "";
    partyMessage.textContent = "";
    splitMessage.textContent = "";
    serverMessage.textContent = "";

    saveState();
    updateUI();

    displayMessage(
        resetMessage,
        "All local loot has been reset.",
        "success"
    );

}


// PHASE 4: SYNC TO SERVER

function syncToServer() {

    // Prepare the exact required JSON structure
    const payload = {

        studentId: studentId,

        state: {
            loot: loot,
            partySize: partySize
        }

    };

    displayMessage(
        serverMessage,
        "Syncing to server...",
        "info"
    );

    // Send application state to the server
    fetch(`serverURL/save/{ananyaSharma}`, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(payload)

    })

    .then(function (response) {

        // Check HTTP response
        if (response.status !== 200) {

            throw new Error("Server request failed.");

        }

        return response.json();

    })

    .then(function (data) {

        // Verify server acknowledgment
        if (data !== null &&
            typeof data === "object" &&
            !Array.isArray(data) &&
            data.status === "saved" &&
            data.studentId === studentId) {

            displayMessage(
                serverMessage,
                "Loot successfully synced to server!",
                "success"
            );

        } else {

            displayMessage(
                serverMessage,
                "Sync failed. Invalid server acknowledgment.",
                "error"
            );

        }

    })

    .catch(function (error) {

        displayMessage(
            serverMessage,
            "Unable to sync with the server. Please try again.",
            "error"
        );

    });

}


// PHASE 4: VALIDATE SERVER RESPONSE

function isValidServerResponse(data) {

    // Check response structure
    if (data === null ||
        typeof data !== "object" ||
        Array.isArray(data)) {

        return false;

    }

    // Verify student ID
    if (data.studentId !== studentId) {

        return false;

    }

    // Handle the empty response shape
    if (data.status === "empty") {

        return !Object.hasOwn(data, "state");

    }

    // Reject unexpected status values
    if (data.status !== "loaded") {

        return false;

    }

    // Validate the complete returned state
    return isValidState(data.state);

}



// PHASE 4: APPLY VALIDATED SERVER STATE

function applyServerState(state) {

    // Assign validated values to memory
    loot = state.loot;
    partySize = state.partySize;

    // Update party-size input
    partyInput.value = partySize;

    // Update split visibility if inventory is empty
    if (loot.length === 0) {

        showSplit = false;

    }

    // Save locally before rendering
    const savedLocally = saveState();

    // Render the newly assigned state
    updateUI();

    // Clear previous feedback
    partyMessage.textContent = "";
    lootMessage.textContent = "";
    splitMessage.textContent = "";
    resetMessage.textContent = "";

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


// PHASE 4: LOAD FROM SERVER

function loadFromServer() {

    displayMessage(
        serverMessage,
        "Loading from server...",
        "info"
    );

    // Request previously saved state
    fetch(`serverURL/load/{studentId}`, {

        method: "GET",
        cache: "no-store"

    })

    .then(function (response) {

        // Check HTTP response
        if (response.status !== 200) {

            throw new Error("Server request failed.");

        }

        return response.json();

    })

    .then(function (data) {

        // Validate before changing application state
        if (!isValidServerResponse(data)) {

            displayMessage(
                serverMessage,
                "Invalid server data. Current loot was preserved.",
                "error"
            );

            return;

        }

        // Handle an empty server response
        if (data.status === "empty") {

            displayMessage(
                serverMessage,
                "No saved data exists on the server.",
                "info"
            );

            return;

        }

        // Only validated data reaches this function
        applyServerState(data.state);

    })

    .catch(function (error) {

        displayMessage(
            serverMessage,
            "Unable to load from the server. Please try again.",
            "error"
        );

    });

}


// EVENT LISTENERS


addButton.addEventListener("click", addLoot);

splitButton.addEventListener("click", splitLoot);

resetButton.addEventListener("click", resetAll);

partyInput.addEventListener("change", updatePartySize);

// Phase 4 event listeners
syncButton.addEventListener("click", syncToServer);

loadButton.addEventListener("click", loadFromServer);


// INITIAL PAGE LOAD

restoreState();

updateUI();


// inputs
var state = "idle"; // idle, dragging, selecting, selected
var selectedWaypointIndex = null;
var shiftHeld = false;

var currentRightClickedPathIndex = null;

var pathHistory = [];

function savePathsToHistory() {
    let pathSnap = new PathSnapshot();
    for (let path of pathManager.paths) {
        let newPath = new Path(path.name);
        newPath.waypoints = path.waypoints.map(wp => Waypoint.newWaypoint(wp.name, wp.x, wp.y, wp.theta, wp.maxVelocity, wp.maxAcceleration, wp.maxDeceleration, wp.endingVelocity, wp.tolerance));
        newPath.selected = path.selected;
        newPath.isVisible = path.isVisible;

        pathSnap.currentIndex = pathManager.currentIndex;
        pathSnap.paths.push(newPath);
    }
    pathHistory.push(pathSnap);
    if (pathHistory.length > 20) {
        pathHistory.shift();
    }
}

// Undo/Redo functionality
function undo() {
    // alert("undoing");
    if (pathHistory.length > 0) {
        pathManager.setPathSnapshot(pathHistory.pop());
        renderer.robotDistance = 0;
        sidebar.initializeSidebar();
        sidebar.addEventListenersToSidebarInputs();
        sidebar.updateSidebar();
        
        updatePathButtons();

        renderer.redrawEverything();
        animator.resetAnimation();
    }
}

window.electronAPI.onUndo(() => undo());

// document.getElementById("duplicate-and-mirror-button").addEventListener("click", () => {
//     let totalLength = pathManager.paths.length;
//     for (let i = 0; i < totalLength; i ++) {
//         savePathsToHistory();
//         pathManager.duplicateAndMirrorPath(i);
//     }
//     sidebar.initializeSidebar();
//     sidebar.addEventListenersToSidebarInputs();
//     sidebar.updateSidebar();
//     animator.resetAnimation();
//     updatePathButtons();
//     renderer.redrawEverything();
// });
            

// MARK: Right click

window.electronAPI.onMenuOptionSelected((action) => {
    console.log(`User clicked menu item with action: ${action}`)
    console.log(`Current right clicked path index: ${currentRightClickedPathIndex}`)

    if (action === 'delete-path') {
        if (pathManager.paths.length == 1) {
            return;
        }
        savePathsToHistory();
        pathManager.removePath(currentRightClickedPathIndex);
        sidebar.initializeSidebar();
        sidebar.addEventListenersToSidebarInputs();
        sidebar.updateSidebar();
        animator.resetAnimation();
        updatePathButtons();
        renderer.redrawEverything();
    }
    else if (action === 'duplicate-path') {
        savePathsToHistory();
        pathManager.duplicatePath(currentRightClickedPathIndex);
        sidebar.initializeSidebar();
        sidebar.addEventListenersToSidebarInputs();
        sidebar.updateSidebar();
        animator.resetAnimation();
        updatePathButtons();
        renderer.redrawEverything();
    }
    else if (action === 'duplicate-and-mirror-path') {
        savePathsToHistory();
        pathManager.duplicateAndMirrorPath(currentRightClickedPathIndex);
        sidebar.initializeSidebar();
        sidebar.addEventListenersToSidebarInputs();
        sidebar.updateSidebar();
        animator.resetAnimation();
        updatePathButtons();
        renderer.redrawEverything();
    }
    else if (action === 'calculate-all-end-vels') {
        savePathsToHistory();
        pathManager.paths[currentRightClickedPathIndex].updateAllWaypointEndingVelocities();
        sidebar.initializeSidebar();
        sidebar.addEventListenersToSidebarInputs();
        sidebar.updateSidebar();
        animator.resetAnimation();
        updatePathButtons();
        renderer.redrawEverything();
    }
})

function setPathAsChangesMade(path) {
    if (!path.changesMadeSinceLastPush) {
        path.changesMadeSinceLastPush = true;
        updatePathButtons();
    }
}

function updatePathButtons() {
    document.getElementById("paths").innerHTML = '';

    for (let i = 0; i < pathManager.paths.length; i++) {
        if (pathManager.pathNameFilter && !pathManager.paths[i].name.toLowerCase().includes(pathManager.pathNameFilter)) {
            continue;
        }
        let pathDiv = document.createElement("div");
        pathDiv.className = "path-button-container" + (pathManager.paths[i].selected ? " selected" : "");

        if (pathManager.paths[i].selected) {
            pathManager.paths[i].isVisible = true;
        }

        let pathButton = document.createElement("button");
        pathButton.className = "path-name" + (pathManager.paths[i].selected ? " selected" : "");
        pathButton.id = `path-button-${i}`;
        pathButton.innerText = pathManager.paths[i].changesMadeSinceLastPush ? `* ${pathManager.paths[i].name}` : pathManager.paths[i].name;
        pathButton.onclick = () => setNewPath(i);

        //const specialZone = document.getElementById('my-right-click-zone')

        pathButton.addEventListener('contextmenu', (event) => {
            event.preventDefault()
            currentRightClickedPathIndex = i;
            window.electronAPI.showCustomMenu({ pathIndex: i })
        });

        pathDiv.appendChild(pathButton);

        let isVisibleCheckbox = document.createElement("input");
        isVisibleCheckbox.className = "path-visible-checkbox";
        isVisibleCheckbox.type = "checkbox";
        isVisibleCheckbox.checked = pathManager.paths[i].isVisible;
        
        isVisibleCheckbox.onchange = () => {
            pathManager.paths[i].isVisible = isVisibleCheckbox.checked;
            renderer.redrawEverything();
        };
        pathDiv.appendChild(isVisibleCheckbox);

        document.getElementById("paths").appendChild(pathDiv);
    }

    let addPathButton = document.createElement("button");
    addPathButton.className = "path-name";
    addPathButton.id = "add-path-button";
    addPathButton.innerText = "+";
    addPathButton.onclick = () => {
        savePathsToHistory();

        let pathToAdd = pathManager.addPath();

        setPathAsChangesMade(pathToAdd);
        
        sidebar.initializeSidebar();
        sidebar.addEventListenersToSidebarInputs();
        sidebar.updateSidebar();

        updatePathButtons();
        renderer.redrawEverything();
        animator.resetAnimation();
    }

    document.getElementById("paths").appendChild(addPathButton);

    document.getElementById("path-input").value = pathManager.currentPath.name;
    document.getElementById("path-input").onchange = () => {
        pathManager.currentPath.name = document.getElementById("path-input").value;
        setPathAsChangesMade(pathManager.currentPath);
        updatePathButtons();
    }
}

function setNewPath(index) {
    pathManager.setNewPath(index);
    sidebar.initializeSidebar();
    sidebar.addEventListenersToSidebarInputs();
    sidebar.updateSidebar();
    animator.resetAnimation();
    updatePathButtons();
    renderer.redrawEverything();
}

window.addEventListener('initialize', () => {
    sidebar.addEventListenersToSidebarInputs();
    updatePathButtons();
});

// MARK: Adding Constant
document.getElementById("add-constant").addEventListener("change", (event) => {
    const selectedConstantName = event.target.value;
    const fieldConstantsPath = pathManager.getFieldConstantsPath();

    if (fieldConstantsPath) {
        const constantWaypoint = fieldConstantsPath.waypoints.find(wp => wp.name == selectedConstantName);
        if (constantWaypoint) {
            savePathsToHistory();
            pathManager.currentPath.addWaypoint(constantWaypoint);
            setPathAsChangesMade(pathManager.currentPath);
            sidebar.initializeSidebar();
            sidebar.addEventListenersToSidebarInputs();
            sidebar.updateSidebar();
            renderer.redrawEverything();
        }
    }
});


// MARK: Mouse Inputs
document.addEventListener('mousemove', (event) => {
    // Get the bounding rectangle of the canvas
    const rect = canvas.getBoundingClientRect();
    
    // Calculate mouse coordinates relative to the canvas
    let mouseX = Renderer.convertXPixelsToInches(event.clientX - rect.left);
    let mouseY = Renderer.convertYPixelsToInches(event.clientY - rect.top);

    mouseX = Math.min(Math.max(mouseX, 0), FIELD_WIDTH);
    mouseY = Math.min(Math.max(mouseY, 0), FIELD_HEIGHT);

    // if the mouse was clicked down on a waypoint but not moved yet
    if (state === "selecting") {
        state = "dragging";
    }

    // if it's dragging a waypoint
    if (state === "dragging" && pathManager.currentPath.selectedWaypointIndex != null) {
        pathManager.currentPath.moveWaypoint(pathManager.currentPath.selectedWaypointIndex, mouseX, mouseY);
        setPathAsChangesMade(pathManager.currentPath);
        renderer.redrawEverything();
        sidebar.updateSidebar();
        animator.resetAnimation();
    }
    else {
        // check if the mouse is hovering over any of the waypoints
        // if so, change mouse to pointer
        for (let x = 0; x < pathManager.currentPath.waypoints.length; x ++) {
            if (Renderer.isWithinSquare(mouseX, mouseY, pathManager.currentPath.waypoints[x].getAbsoluteWaypoint().x, pathManager.currentPath.waypoints[x].getAbsoluteWaypoint().y, WAYPOINT_TOLERANCE)) {
                document.body.style.cursor = 'pointer';
                break;
            }
            if (x === pathManager.currentPath.waypoints.length - 1) {
                document.body.style.cursor = 'default';
            }
        }
    }
});

canvas.addEventListener('mousedown', (event) => {
    // Get the bounding rectangle of the canvas
    const rect = canvas.getBoundingClientRect();

    // Calculate mouse coordinates relative to the field
    const mouseX = Renderer.convertXPixelsToInches(event.clientX - rect.left);
    const mouseY = Renderer.convertYPixelsToInches(event.clientY - rect.top);

    for (let x = 0; x < pathManager.currentPath.waypoints.length; x ++) {
        // if the user click is on a waypoint
        if (Renderer.isWithinSquare(mouseX, mouseY, pathManager.currentPath.waypoints[x].getAbsoluteWaypoint().x, pathManager.currentPath.waypoints[x].getAbsoluteWaypoint().y, WAYPOINT_TOLERANCE)) {
            pathManager.currentPath.selectWaypoint(x);
            state = "selecting";
            break;
        }

        // if the user click isn't on a waypoint
        if (x === pathManager.currentPath.waypoints.length - 1) {
            if ((state == "idle") && shiftHeld) {
                savePathsToHistory();
                // create a new waypoint
                pathManager.currentPath.addWaypoint(new Waypoint(mouseX, mouseY, pathManager.currentPath.waypoints[pathManager.currentPath.waypoints.length - 1].theta).withName(`way${pathManager.currentPath.waypoints.length}`));
                setPathAsChangesMade(pathManager.currentPath);
                sidebar.initializeSidebar();
                sidebar.addEventListenersToSidebarInputs();
            }
            pathManager.currentPath.deselectWaypoint();
            state = "idle";
            break;
        }
    }

    renderer.redrawEverything();
    sidebar.updateSidebar();
});

canvas.addEventListener('mouseup', (event) => {
    if (state === "dragging") {
        pathManager.currentPath.deselectWaypoint();
        state = "idle";
        renderer.redrawEverything();
    }
    else if (state === "selecting") {
        state = "selected";
    }
    else if (state == "selected") {
        pathManager.currentPath.deselectWaypoint();
        state = "idle";
    }
});

// MARK: Path filter

document.getElementById("path-filter").addEventListener("input", (event) => {
    const filterText = event.target.value.toLowerCase();
    pathManager.pathNameFilter = filterText;

    updatePathButtons();
});

// MARK: Key Inputs
document.addEventListener('keydown', (event) => {
    if (event.key === 'Delete' || event.key == 'Backspace') {
        if (pathManager.currentPath.waypoints.length == 1) {
            return;
        }
        if (state == "selected" || state == "selecting") {
            savePathsToHistory();
            // remove the selected waypoint
            pathManager.currentPath.removeSelectedWaypoint();
            setPathAsChangesMade(pathManager.currentPath);
            pathManager.currentPath.selectWaypoint(pathManager.currentPath.waypoints.length - 1);
            state = "selected";
            sidebar.initializeSidebar();
            sidebar.addEventListenersToSidebarInputs();
            animator.resetAnimation();
            renderer.redrawEverything();
        }
    }

    if (event.key == 'Shift') {
        shiftHeld = true;
    }

    if (event.key == 'b') {
        animator.toggleAnimation();
    }

    // if (event.key == 'n') {
    //     animator.stopAnimation();
    // }

    // if (event.key == 'r') {
    //     animator.resetAnimation();
    // }

    if (event.key == 'j') {
        exporter.toggleJava(pathManager.currentPath);
    }

    if (event.key == 'ArrowRight') {
        pathManager.currentPath.rotateSelectedWaypoint(-1);
        sidebar.updateSidebar();
        renderer.redrawEverything();
    }
    if (event.key == 'ArrowLeft') {
        pathManager.currentPath.rotateSelectedWaypoint(1);
        sidebar.updateSidebar();
        renderer.redrawEverything();
    }
});

document.addEventListener('keyup', (event) => {
    if (event.key == 'Shift') {
        shiftHeld = false;
    }
})

document.getElementById("add-waypoint").onclick = () => {
    savePathsToHistory();
    pathManager.currentPath.addWaypoint(new Waypoint(50, 50, pathManager.currentPath.waypoints[pathManager.currentPath.waypoints.length - 1].theta).withName(`way${pathManager.currentPath.waypoints.length}`));
    setPathAsChangesMade(pathManager.currentPath);
    sidebar.initializeSidebar();
    sidebar.addEventListenersToSidebarInputs();
    renderer.redrawEverything();
};


// document.getElementById("add-path-break").onclick = () => {
//     pathManager.currentPath.waypoints[pathManager.currentPath.waypoints.length - 1].isPathBreak = true;
//     pathManager.currentPath.waypoints[pathManager.currentPath.waypoints.length - 1].endingVelocity = 0;
//     pathManager.currentPath.addWaypoint(new Waypoint(50, 50, 0).withName(`way${pathManager.currentPath.waypoints.length}`));
    
//     sidebar.initializeSidebar();
//     sidebar.addEventListenersToSidebarInputs();
//     renderer.redrawEverything(paths);
// }

// MARK: Settings
document.getElementById("settings-button").onclick = () => {
    document.getElementById("settings").style.display = "block";
    document.getElementById("main").style.opacity = "80%";
}

document.getElementById("settings-exit").onclick = () => {
    document.getElementById("settings").style.display = "none";
    document.getElementById("main").style.opacity = "100%";
}

const checkForRobotButton = document.getElementById('check-devices-btn');
var connectedToRobot = false;

checkForRobotButton.addEventListener('click', async () => {
    const response = await window.electronAPI.checkAdb();

    if (response.success) {
        document.getElementById("robot-connect-status").innerText = "CONNECTED";
        document.getElementById("robot-connect-status").style.color = "green";
    }
    else {
        document.getElementById("robot-connect-status").innerText = "NOT CONNECTED";
        document.getElementById("robot-connect-status").style.color = "red";
    }
    alert(response.message);
})

// setInterval(async () => {
//     const response = await window.electronAPI.checkAdb();

//     if (response.success) {
//         document.getElementById("robot-connect-status").innerText = "CONNECTED";
//         document.getElementById("robot-connect-status").style.color = "green";
//     }
//     else {
//         document.getElementById("robot-connect-status").innerText = "NOT CONNECTED";
//         document.getElementById("robot-connect-status").style.color = "red";
//     }
// }, 3000);

const loadFromRobotButton = document.getElementById('load-robot-btn');
loadFromRobotButton.addEventListener('click', async () => {
    const response = await window.electronAPI.listPathsOnRobot();

    if (response.success) {
        alert(response.paths);

        pathManager.clearPaths();

        var currPath = 0;

        response.paths.forEach(async name => {
            const pathResponse = await window.electronAPI.loadPathOnRobot(name);
            if (pathResponse.success) {
                // alert("Successfully loaded path " + name);
                pathManager.addPathFromJson(pathResponse.data);
            }
            else {
                alert("ERROR while loading path " + name);
            }

            currPath += 1;

            if (currPath >= response.paths.length) {
                alert("we dn");
                setNewPath(0);

                pathManager.linkEachWaypointToFieldWaypoint();
            }
        });
    }
    else {
        alert(response.message);
    }
});

const uploadButton = document.getElementById('upload-btn');
const uploadFieldConstantsButton = document.getElementById('upload-field-constants');

// MARK: JSON
uploadButton.addEventListener('click', async () => {
    try {
        const jsonData = await window.electronAPI.selectAndReadJson();
    
        if (jsonData) {

            try {
                pathManager.currentPath.waypoints = [];

                jsonData.waypoints.forEach(element => {

                    pathManager.currentPath.addWaypoint(Waypoint.fromJson(element));
                });
                pathManager.currentPath.name = jsonData.name;
                pathManager.linkEachWaypointToFieldWaypoint();
                updatePathButtons();
                sidebar.initializeSidebar();
                sidebar.addEventListenersToSidebarInputs();
                renderer.redrawEverything();

                alert("Successfully loaded JSON");
            }
            catch (error) {
                alert("Unable to load, there might be an error of some sorts");
                alert(error);
            }
        } 
    } 
    catch (error) {
        alert("Error reading the JSON file. Make sure it is valid JSON format.");
    }
});

uploadFieldConstantsButton.addEventListener('click', async () => {
    try {
        const jsonData = await window.electronAPI.selectAndReadJson();

        if (jsonData) {
            try {
                const fieldConstantsPath = new Path("Field Constants");

                fieldConstantsPath.waypoints = [];
                jsonData.waypoints.forEach(element => {
                    fieldConstantsPath.addWaypoint(Waypoint.fromJson(element));
                });
                pathManager.setFieldConstantsPath(fieldConstantsPath);
                pathManager.linkEachWaypointToFieldWaypoint();
                updatePathButtons();
                sidebar.initializeSidebar();
                sidebar.addEventListenersToSidebarInputs();
                renderer.redrawEverything();
                alert("Successfully loaded Field Constants JSON");
            }
            catch (error) {
                alert("Some error");
                alert(error);
            }
        }
    }
    catch (error) {
        alert("Error reading the JSON file. Make sure it is valid JSON format.");
    }
});

const exportButton = document.getElementById('export-btn');

exportButton.addEventListener('click', async () => {

    const response = await window.electronAPI.exportJSON(pathManager.currentPath.name, exporter.exportJson(pathManager.currentPath));

    if (response.success) {
        alert(`File exported successfully to: ${response.filePath}`);
    } 
    else {
        alert(`Export failed: ${response.error || response.message}`);
    }
});

const pushToRobotButton = document.getElementById('push-robot-btn');

pushToRobotButton.addEventListener('click', async () => {
    const response = await window.electronAPI.sendPathToRobot(pathManager.currentPath.name, exporter.exportJson(pathManager.currentPath));
    pathManager.currentPath.changesMadeSinceLastPush = false;
    updatePathButtons();

    alert(response.message);
});

const pushAllChangedButton = document.getElementById('push-changed-btn');

pushAllChangedButton.addEventListener('click', async () => {
    const changedPaths = pathManager.getChangedPaths();
    for (const path of changedPaths) {
        const response = await window.electronAPI.sendPathToRobot(path.name, exporter.exportJson(path));
        if (!response.success) {
            alert(`Failed to push path ${path.name}: ${response.message}`);
            updatePathButtons();
            return;
        }
        else {
            path.changesMadeSinceLastPush = false;
        }
    }
    updatePathButtons();
    alert("All changed paths pushed successfully!");
});

// MARK: Timeline

let dragging = false;

document.getElementById('timeline').addEventListener('mousedown', (event) => {
    pathManager.currentPath.computeTimeSegments();

    dragging = true;
});


document.addEventListener('mousemove', (event) => {
    if (dragging) {
        // Get the bounding rectangle of the canvas
        const rect = document.getElementById('timeline').getBoundingClientRect();

        // Calculate mouse coordinates relative to the field
        const mouseX = event.clientX - rect.left;

        const clampedMouseX = Math.min(Math.max(mouseX, 0), rect.width);

        let percent = clampedMouseX / rect.width;

        // clamp between 0 and 1
        percent = Math.min(Math.max(percent, 0), 1);

        const time = percent * pathManager.currentPath.totalAnimationTime;

        animator.stopAnimation();

        renderer.robotDistance = pathManager.currentPath.getDistanceAlongPath(time);
        renderer.redrawEverything();

        animator.stopAnimation();

        document.getElementById('timeline-handle').style.left = `${percent * 100}%`;
        document.getElementById('timeline-progress').style.width = `${percent * 100}%`;
    }
});

document.addEventListener('mouseup', (event) => {
    dragging = false;
});

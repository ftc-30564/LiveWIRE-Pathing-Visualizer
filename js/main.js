var renderer;
var sidebar;
var exporter;
var animator;
var pathManager;
var fieldConstants;

async function initialize() {
    await Settings.loadSettings();

    pathManager = new PathManager();
    pathManager.addPath();
    pathManager.addPathWithName("Field Constants");
    pathManager.paths[pathManager.paths.length - 1].isFieldConstantsPath = true;
    pathManager.setNewPath(0);

    pathManager.paths[pathManager.paths.length - 1].waypoints = [];

    pathManager.paths[pathManager.paths.length - 1].addWaypoint(new Waypoint(0, 0, 0).withName("Origin"));
    pathManager.paths[pathManager.paths.length - 1].addWaypoint(new Waypoint(0, 144, 0).withName("Field Corner 4"));
    pathManager.paths[pathManager.paths.length - 1].addWaypoint(new Waypoint(144, 144, 0).withName("Field Corner 2"));
    pathManager.paths[pathManager.paths.length - 1].addWaypoint(new Waypoint(144, 0, 0).withName("Field Corner 1"));

    renderer = new Renderer(pathManager);
    sidebar = new Sidebar(renderer, pathManager);
    exporter = new Export();
    animator = new Animator(renderer, pathManager);


    renderer.redrawEverything();
    sidebar.initializeSidebar();
    animator.resetAnimation();

    const event = new Event('initialize');
    window.dispatchEvent(event);
}

initialize();

window.addEventListener("resize", () => {
    renderer.redrawEverything();
});
// A class that manages the collection of key waypoints that are used across paths. 
// Similar to a path but doesn't contain any path-specific information like max velocity, acceleration, etc.
class FieldWaypoints {
    constructor() {
        this.waypoints = [];
    }

    addWaypoint(waypoint) {
        this.waypoints.push(waypoint);
    }

    getWaypointByName(name) {
        for (let i = 0; i < this.waypoints.length; i++) {
            if (this.waypoints[i].name === name) {
                return this.waypoints[i];
            }
        }
        return null;
    }
}
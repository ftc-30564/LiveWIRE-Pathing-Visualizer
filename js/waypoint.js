class Waypoint {
    constructor(x, y, theta) {
        this.x = x;
        this.y = y;
        this.theta = theta;

        this.name = "Waypoint";
        this.maxVelocity = Settings.getMaxVelocityDefault();
        this.maxAcceleration = Settings.getMaxAccelDefault();
        this.maxDeceleration = Settings.getMaxDecelDefault();
        this.tolerance = Settings.getToleranceDefault();
        this.endingVelocity = 0;

        this.timeAtAccelerationEnd = 0;
        this.timeToCruise = 0;
        this.timeToDecelerate = 0;

        this.distanceToAccelerate = 0;
        this.distanceToCruise = 0;
        this.distanceToDecelerate = 0;

        this.maxPossibleVelocity = 0;

        this.selected = false;
        this.dropdownEnabled = false;
        this.sidebarElement = null;

        // if it is the last waypoint in a path
        this.isPathBreak = false;

        this.distanceIntoPath = 0;

        this.headingStrategy = "interpolation"; // or "tangent", "tracking", "supplier"
        this.trackedPointX = null;
        this.trackedPointY = null; 
        // if this waypoint is linked to a field waypoint, this is the name of that field waypoint
        // this will correspond to a waypoint in the FieldWaypoints class
        this.fieldWaypointName = ""; 
    }

    static newWaypoint(name, x, y, theta, maxVelocity, maxAcceleration, maxDeceleration, endingVelocity, tolerance) {
        let wp = new Waypoint(x, y, theta);
        wp.name = name;
        wp.maxVelocity = maxVelocity;
        wp.maxAcceleration = maxAcceleration;
        wp.maxDeceleration = maxDeceleration;
        wp.endingVelocity = endingVelocity;
        wp.tolerance = tolerance;
        return wp;
    }

    withName(name) {
        this.name = name;
        return this;
    }

    copy() {
        let ret = new Waypoint(this.x, this.y, this.theta);
        ret.name = this.name;
        ret.maxVelocity = this.maxVelocity;
        ret.maxAcceleration = this.maxAcceleration;
        ret.maxDeceleration = this.maxDeceleration;
        ret.endingVelocity = this.endingVelocity;
        ret.tolerance = this.tolerance;
        ret.isPathBreak = this.isPathBreak;
        return ret;
    }

    withName(name) {
        this.name = name;
        return this;
    }

    // returns the absolute position of the waypoint, taking into account if the waypoint is linked to anything
    getAbsoluteWaypoint() {
        return this;
    }

    setAbsoluteX(x) {
        this.x = x;
        
    }

    setAbsoluteY(y) {
        this.y = y;
        
    }

    setAbsoluteTheta(theta) {
        this.theta = theta;
        
    }

    static fromJson(obj) {
        let ret = new Waypoint(obj.x, obj.y, obj.theta);

        ret.name = obj.name;
        ret.maxVelocity = obj.maxVelocity;
        ret.maxAcceleration = obj.maxAcceleration;
        ret.endingVelocity = obj.endingVelocity;
        ret.tolerance = obj.tolerance;
        ret.isPathBreak = obj.isPathBreak;
        ret.fieldWaypointName = obj.fieldWaypointName;
        ret.headingStrategy = obj.headingStrategy;
        ret.trackedPointX = obj.trackedPointX;
        ret.trackedPointY = obj.trackedPointY;
        ret.fieldWaypointName = obj.fieldWaypointName;

        return ret;
    }

    setSidebarElement(element) {
        this.sidebarElement = element;
    }

    add(other) {
        return new Waypoint(this.x + other.x, this.y + other.y, this.theta + other.theta);
    }

    minus(other) {
        return new Waypoint(this.x - other.x, this.y - other.y, this.theta - other.theta);
    }

    distanceFrom(other) {
        return Math.sqrt(Math.pow(this.getAbsoluteWaypoint().x - other.getAbsoluteWaypoint().x, 2) + Math.pow(this.getAbsoluteWaypoint().y - other.getAbsoluteWaypoint().y, 2))
    }

    getAngleRadians() {
        return this.theta * (Math.PI / 180);
    }

    angleWithRadians(other) {
        return Math.atan2(other.getAbsoluteWaypoint().y - this.getAbsoluteWaypoint().y, other.getAbsoluteWaypoint().x - this.getAbsoluteWaypoint().x);
    }

    setSelected(selected) {
        this.selected = selected;
        if (this.sidebarElement != null) {
            if (this.selected) {
                this.sidebarElement.style.border = "3px solid rgb(0, 143, 238)";
            }
            else {
                this.sidebarElement.style.border = "none";
            }
        }
    }
}

// version of Waypoint used solely for exporting as json
class StrippedWaypoint {
    constructor(waypoint) {
        this.name = waypoint.name;
        this.x = waypoint.x;
        this.y = waypoint.y;
        this.theta = waypoint.theta;

        this.maxVelocity = +waypoint.maxVelocity;
        this.maxAcceleration = +waypoint.maxAcceleration;
        this.maxDeceleration = +waypoint.maxDeceleration;
        this.endingVelocity = +waypoint.endingVelocity;
        this.tolerance = +waypoint.tolerance;

        this.isPathBreak = waypoint.isPathBreak;

        this.headingStrategy = waypoint.headingStrategy;
        this.trackedPointX = +waypoint.trackedPointX;
        this.trackedPointY = +waypoint.trackedPointY;

        this.fieldWaypointName = waypoint.fieldWaypointName;
    }
}
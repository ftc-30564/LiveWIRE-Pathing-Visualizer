class Path {
    static createPath(name, selected, isVisible, waypoints, selectedWaypointIndex, totalAnimationTime) {
        let ret = new Path(name);
        ret.selected = selected;
        ret.isVisible = isVisible;

        ret.waypoints = [];

        waypoints.forEach(waypoint => {
            ret.waypoints.push(waypoint.copy());
        });

        ret.selectedWaypointIndex = selectedWaypointIndex;
        ret.totalAnimationTime = totalAnimationTime;
        ret.updateWaypointChain();

        return ret;
    }

    constructor(name) {
        this.name = name;
        this.selected = false;
        this.isVisible = false;
        this.waypoints = [new Waypoint(50, 50, 0).withName("way0"), new Waypoint(75, 75, 45).withName("way1")];
        this.selectedWaypointIndex = null;
        this.totalAnimationTime = 0;
        this.isFieldConstantsPath = false;
        this.changesMadeSinceLastPush = false;
        this.updateWaypointChain();
    }

    setFieldConstantsPath(isFieldConstantsPath) {
        this.isFieldConstantsPath = isFieldConstantsPath;
    }

    dup() {
        return Path.createPath(this.name, this.selected, this.isVisible, this.waypoints, this.selectedWaypointIndex, this.totalAnimationTime);
    }

    mirrorWaypoint(index) {
        

        let waypoint = this.waypoints[index];
        waypoint.x = 144 - waypoint.x
        waypoint.y = 144 - waypoint.y;
        
        waypoint.theta = (((waypoint.theta + 180) % 360) + 360) % 360;
    }

    addWaypoint(waypoint) {
        this.waypoints.push(waypoint);
        this.updateWaypointChain();

        if (this.isFieldConstantsPath) {
            waypoint.fieldWaypointName = waypoint.name;
        }
    }

    removeWaypoint(index) {
        this.waypoints.splice(index, 1);
        this.updateWaypointChain();
    }

    removeSelectedWaypoint() {

        if (this.selectedWaypointIndex != null) {
            this.removeWaypoint(this.selectedWaypointIndex);
        }
        this.selectedWaypointIndex = null;
    }

    moveWaypoint(waypointIndex, newX, newY) {
        this.waypoints[waypointIndex].setAbsoluteX(newX);
        this.waypoints[waypointIndex].setAbsoluteY(newY);
        this.updateWaypointChain();
    }

    selectWaypoint(index) {
        this.deselectWaypoint();
        
        this.selectedWaypointIndex = index;
        this.waypoints[index].selected = true;

        this.waypoints[index].sidebarElement.style.border = "5px solid rgb(0, 143, 238)";
    }

    deselectWaypoint() {
        if (this.selectedWaypointIndex != null) {
            this.waypoints[this.selectedWaypointIndex].sidebarElement.style.border = "none";
            this.waypoints[this.selectedWaypointIndex].selected = false;
        }
        this.selectedWaypointIndex = null;
    }

    rotateSelectedWaypoint(deltaTheta) {
        if (this.selectedWaypointIndex != null) {
            this.waypoints[this.selectedWaypointIndex].theta += deltaTheta;
        }
    }

    // updates the distances between each waypoint
    updateWaypointDistances() {
        let runningDistance = 0;
        for (let x = 1; x < this.waypoints.length; x ++) {
            runningDistance += this.waypoints[x].distanceFrom(this.waypoints[x-1]);
            this.waypoints[x].distanceIntoPath = runningDistance;
        }
    }

    getDistancesOfPathBreaks() {
        let ret = [];
        let runningDistance = 0;
        for (let x = 1; x < this.waypoints.length; x ++) {
            runningDistance += this.waypoints[x].distanceFrom(this.waypoints[x-1]);

            if (this.waypoints[x].isPathBreak) {
                ret.push(runningDistance);
            }
        }
        ret.push(runningDistance); // add the end of the path as a path break
        return ret;
    }

    updateAllWaypointEndingVelocities() {
        for (let x = 0; x < this.waypoints.length; x ++) {
            this.updateWaypointEndingVelocity(x);
        }
    }

    updateWaypointEndingVelocity(index) {
        if (index == 0 || index == this.waypoints.length-1 || this.waypoints[index].isPathBreak) {
            this.waypoints[index].endingVelocity = 0;
            return;
        }

        let angleDifference = this.waypoints[index].getAbsoluteWaypoint().angleWithRadians(this.waypoints[index+1].getAbsoluteWaypoint()) - this.waypoints[index-1].getAbsoluteWaypoint().angleWithRadians(this.waypoints[index].getAbsoluteWaypoint());
        this.waypoints[index].endingVelocity = Math.min((Math.abs(Math.cos(angleDifference / 2)) * Settings.getSlowdownDefault()) * this.waypoints[index-1].maxVelocity, this.waypoints[index].maxVelocity);
    }

    // any time a new waypoint is created, or waypoints are moved, this should be called.
    // this updates the distances and ending velocities between the two 
    updateWaypointChain() {
        this.updateWaypointDistances();
    }

    // computes the time to accelerate, cruise, and decelerate for each waypoint.
    // this is used for animation, and stores each one to the waypoint
    computeTimeSegments() {
        this.totalAnimationTime = 0;
        for (let x = 0; x < this.waypoints.length-1; x++) {
            let waypoint = this.waypoints[x].getAbsoluteWaypoint();

            let accel = +waypoint.maxAcceleration;
            let decel = +this.waypoints[x+1].maxDeceleration;

            waypoint.maxPossibleVelocity = Math.min(waypoint.maxVelocity, 
                Math.sqrt(((2 * accel * decel * waypoint.distanceFrom(this.waypoints[x+1])) + (decel * Math.pow(waypoint.endingVelocity, 2)) + (accel * Math.pow(this.waypoints[x+1].endingVelocity, 2))) / (accel + decel)));
            
            waypoint.timeAtAccelerationEnd = (waypoint.maxPossibleVelocity - waypoint.endingVelocity) / accel;
            // d = vi*t + (1/2)at^2
            waypoint.distanceToAccelerate = (waypoint.endingVelocity * waypoint.timeAtAccelerationEnd) + (1/2)*accel*Math.pow(waypoint.timeAtAccelerationEnd, 2);

            let timeToDecelerate = (waypoint.maxPossibleVelocity - this.waypoints[x+1].endingVelocity) / decel;
            
            waypoint.distanceToDecelerate = (waypoint.maxPossibleVelocity * timeToDecelerate) - (1/2)*decel*Math.pow(timeToDecelerate, 2);
            waypoint.distanceToCruise = waypoint.distanceFrom(this.waypoints[x+1]) - (waypoint.distanceToAccelerate + waypoint.distanceToDecelerate);
            waypoint.timeAtCruiseEnd = waypoint.timeAtAccelerationEnd + (waypoint.distanceToCruise / waypoint.maxPossibleVelocity);
            waypoint.timeAtDecelerationEnd = waypoint.timeAtCruiseEnd + timeToDecelerate;

            this.totalAnimationTime += waypoint.timeAtDecelerationEnd;
            
            // alert(x);
            // alert(waypoint.distanceFrom(this.waypoints[x+1]));
            // alert("ending vel: " + this.waypoints[x+1].endingVelocity);
            // alert("time at accel end: " + waypoint.timeAtAccelerationEnd);
            // alert("distance to accel: " + waypoint.distanceToAccelerate);
            // alert("time at cruise end: " + waypoint.timeAtCruiseEnd);
            // alert("distance to cruise: " + waypoint.distanceToCruise)
            // alert("time at decel end: " + waypoint.timeAtDecelerationEnd);
            // alert("distance to decel: " + waypoint.distanceToDecelerate);
        }
    }

    // calculates the distance along the path at a given timestamp (seconds)
    getDistanceAlongPath(time) {
        const debug = document.getElementById("debug-text");
        let previousSegmentDistances = 0;
        let previousSegmentTimes = 0;
        for (let x = 0; x < this.waypoints.length-1; x ++) {
            let accel = +this.waypoints[x].maxAcceleration;
            let decel = +this.waypoints[x+1].maxDeceleration;

            if (time > (previousSegmentTimes + this.waypoints[x].timeAtDecelerationEnd)) {
                previousSegmentDistances += this.waypoints[x].distanceFrom(this.waypoints[x+1]); // record distance elapsed
                previousSegmentTimes += this.waypoints[x].timeAtDecelerationEnd;
                continue;
            }
            let timeIntoPath = time - previousSegmentTimes;

            if ((timeIntoPath < 0) || (timeIntoPath > this.waypoints[x].timeAtDecelerationEnd)) {
                alert("Time is invalid, either it is greater than the total time of the path, or less than 0. Time is " + time + ", previous segment times is " + previousSegmentTimes + ", waypoint time at deceleration end is " + this.waypoints[x].timeAtDecelerationEnd);
                return 0;
            }

            if (timeIntoPath < this.waypoints[x].timeAtAccelerationEnd) {
                //debug.innerText = "acceleratin";
                //alert("acceleratin");

                // calculate, based on the given time, how far in the acceleration it is.
                let distanceAccelerating = (this.waypoints[x].endingVelocity * timeIntoPath) + (1/2)*accel*Math.pow(timeIntoPath, 2);
                return previousSegmentDistances + distanceAccelerating;
            }
            else if (timeIntoPath < this.waypoints[x].timeAtCruiseEnd) {
                //debug.innerText = "cruisin";
                //alert("cruisin");
                return previousSegmentDistances + this.waypoints[x].distanceToAccelerate + (this.waypoints[x].maxPossibleVelocity * (timeIntoPath - this.waypoints[x].timeAtAccelerationEnd));
            }
            else {
                // alert(this.waypoints[x].timeAtAccelerationEnd + this.waypoints[x].timeAtCruiseEnd);
                //alert("deceleratin");
                let timeIntoDeceleration = (timeIntoPath - this.waypoints[x].timeAtCruiseEnd);
                // alert("Deceleratin");
                //debug.innerText = "deceleratin";
                //alert(timeIntoDeceleration);
                let distanceDecelerating = (this.waypoints[x].maxPossibleVelocity * timeIntoDeceleration) - (1/2)*decel*Math.pow(timeIntoDeceleration, 2);
                return previousSegmentDistances + this.waypoints[x].distanceToAccelerate + this.waypoints[x].distanceToCruise + distanceDecelerating;
            }
        }

        return this.waypoints[this.waypoints.length-1].distanceIntoPath;
    }
}

class PathSnapshot {
    constructor() {
        this.paths = [];
        this.currentIndex = -1;
    }
}

class PathManager {
    constructor() {
        this.paths = [];
        this.currentPath = null;
        this.currentIndex = 0;
        this.pathNameFilter = "";
    }

    getChangedPaths() {
        return this.paths.filter(path => path.changesMadeSinceLastPush);
    }

    getFieldConstantsPath() {
        for (let x = 0; x < this.paths.length; x++) {
            if (this.paths[x].isFieldConstantsPath) {
                return this.paths[x];
            }
        }
        return null;
    }

    linkEachWaypointToFieldWaypoint() {
        let fieldConstantsPath = this.getFieldConstantsPath();

        if (fieldConstantsPath == null) {
            alert("No field constants path found.");
            return;
        }
        for (let x = 0; x < this.paths.length; x++) {
            if (this.paths[x].isFieldConstantsPath) {
                continue;
            }

            for (let y = 0; y < this.paths[x].waypoints.length; y++) {
                let waypoint = this.paths[x].waypoints[y];
                if (waypoint.fieldWaypointName != "") {
                    let fieldWaypoint = fieldConstantsPath.waypoints.find(wp => wp.name === waypoint.fieldWaypointName);
                    if (fieldWaypoint) {
                        this.paths[x].waypoints[y] = fieldWaypoint;
                    }
                }
            }
        }
    }

    removePath(index) {
        if (index < 0 || index >= this.paths.length) {
            console.error("Invalid path index: " + index);
            return;
        }

        this.paths.splice(index, 1);

        if ((this.currentIndex === index) && (this.paths.length > 1)) {
            this.currentPath = null;
            this.setNewPath(Math.max(0, index - 1));
        } else if (this.currentIndex > index) {
            this.setNewPath(this.currentIndex - 1);
        }
    }

    duplicatePath(index) {
        if (index < 0 || index >= this.paths.length) {
            console.error("Invalid path index: " + index);
            return;
        }

        const dupPath = this.paths[index].dup();

        dupPath.selected = false;
        dupPath.isVisible = false;

        dupPath.name = dupPath.name + "_copy";

        this.paths.push(dupPath);
    }

    duplicateAndMirrorPath(index) {
        if (index < 0 || index >= this.paths.length) {
            console.error("Invalid path index: " + index);
            return;
        }
        const mirroredPath = this.paths[index].dup();

        for (let x = 0; x < mirroredPath.waypoints.length; x ++) {
            mirroredPath.mirrorWaypoint(x);
        }

        mirroredPath.selected = false;
        mirroredPath.isVisible = false;

        if (mirroredPath.name.slice(0, 5) == "blue_") {
            mirroredPath.name = "red_" + mirroredPath.name.slice(5);
        }

        this.paths.push(mirroredPath);
    }

    setPathSnapshot(pathSnapshot) {
        this.paths = pathSnapshot.paths;
        this.currentIndex = pathSnapshot.currentIndex;
        this.currentPath = this.paths[this.currentIndex];
    }

    clearPaths() {
        this.paths = [];
        this.currentPath = null;
        this.currentIndex = 0;
    }

    addPath() {
        this.paths.splice(Math.max(0, this.paths.length-2), 0, new Path("Path" + (this.paths.length)));
        this.setNewPath(Math.max(0, this.paths.length - 2));

        return this.paths[Math.max(0, this.paths.length - 2)];
    }

    addFieldConstantsPath(path) {
        this.paths.push(path);
    }


    addPathWithName(name) {
        this.paths.splice(Math.max(0, this.paths.length-2), 0, new Path(name));
        this.setNewPath(Math.max(0, this.paths.length - 2));
    }
    
    addPathFromJson(obj) {
        var newPath = new Path();
        newPath.waypoints = [];
        
        newPath.name = obj.name;

        obj.waypoints.forEach(waypointData => {
            newPath.waypoints.push(Waypoint.fromJson(waypointData));
        });

        if (newPath.isFieldConstantsPath) {
            this.setFieldConstantsPath(newPath);
        }
        else {
            this.paths.push(newPath);
        }
    }

    setFieldConstantsPath(path) {
        path.isFieldConstantsPath = true;
        for (let x = 0; x < this.paths.length; x++) {
            if (this.paths[x].isFieldConstantsPath) {
                this.paths[x] = path;
                return;
            }
        }
        this.paths.push(path);
    }


    setNewPath(index) {
        if (index < 0 || index >= this.paths.length) {
            console.error("Invalid path index: " + index);
            return;
        }
        if (this.currentPath) {
            this.currentPath.selected = false;
            this.currentPath.isVisible = false;
        }
        this.currentPath = this.paths[index];
        this.currentPath.selected = true;
        this.currentIndex = index;
        this.currentPath.updateWaypointChain();
    }
}
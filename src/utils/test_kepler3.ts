import { orbitalPosition } from './orbital';
import { J2000_JD } from './constants';
import type { OrbitalElements } from '../types';

const elements: OrbitalElements = {
    a: 17.834,
    e: 0.967,
    i: 162.26,
    om: 58.42,
    w: 111.33,
    q: 0.586,
    epoch: 2449400.5,
    tp: 2446470.9,
    period: 27500.0 // approx 75 years
};

// Test if orbitalPosition produces continuous results
let prevPos: any = null;
let jumps = 0;

for (let jd = elements.tp - 1000; jd <= elements.tp + 1000; jd += 10) {
    const pos = orbitalPosition(elements, jd);
    if (prevPos) {
        const dist = pos.distanceTo(prevPos);
        // If the distance jumped massively between 10 days, that's a glitch
        // Halley's Comet shouldn't jump 100+ AU in 10 days
        if (dist > 50) {
            console.log(`JUMP at JD=${jd}: prev=${prevPos.length()}, pos=${pos.length()}, dist=${dist}`);
            jumps++;
        }
    }
    prevPos = pos.clone();
}

console.log(`Test complete. Jumps detected: ${jumps}`);

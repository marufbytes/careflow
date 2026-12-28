"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDhakaDayRange = getDhakaDayRange;
function getDhakaDayRange(date) {
    const day = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka',
    }).format(date);
    const start = new Date(`${day}T00:00:00+06:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { start, end };
}
//# sourceMappingURL=dhaka-day.js.map
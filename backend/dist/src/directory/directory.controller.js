"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DirectoryController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const directory_service_1 = require("./directory.service");
let DirectoryController = class DirectoryController {
    directoryService;
    constructor(directoryService) {
        this.directoryService = directoryService;
    }
    getBranches() {
        return this.directoryService.getBranches();
    }
    getDoctors(branchId) {
        return this.directoryService.getDoctors(branchId);
    }
    getSlots(doctorId) {
        return this.directoryService.getSlots(doctorId);
    }
};
exports.DirectoryController = DirectoryController;
__decorate([
    (0, common_1.Get)('branches'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getBranches", null);
__decorate([
    (0, common_1.Get)('doctors'),
    (0, swagger_1.ApiQuery)({ name: 'branchId', required: false }),
    __param(0, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getDoctors", null);
__decorate([
    (0, common_1.Get)('slots'),
    (0, swagger_1.ApiQuery)({ name: 'doctorId', required: false }),
    __param(0, (0, common_1.Query)('doctorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getSlots", null);
exports.DirectoryController = DirectoryController = __decorate([
    (0, swagger_1.ApiTags)('Directory'),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [directory_service_1.DirectoryService])
], DirectoryController);
//# sourceMappingURL=directory.controller.js.map
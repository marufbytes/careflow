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
const client_1 = require("@prisma/client");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const create_doctor_dto_1 = require("./dto/create-doctor.dto");
const create_branch_dto_1 = require("./dto/create-branch.dto");
const approval_dto_1 = require("./dto/approval.dto");
const join_request_dto_1 = require("./dto/join-request.dto");
const slot_duration_dto_1 = require("./dto/slot-duration.dto");
const request_changes_dto_1 = require("./dto/request-changes.dto");
const directory_service_1 = require("./directory.service");
let DirectoryController = class DirectoryController {
    directoryService;
    constructor(directoryService) {
        this.directoryService = directoryService;
    }
    getBranches() {
        return this.directoryService.getBranches();
    }
    createBranch(dto, req) {
        return this.directoryService.createBranch(dto, req.user.id);
    }
    getDoctors(branchId) {
        return this.directoryService.getDoctors(branchId);
    }
    getDoctorRequests() {
        return this.directoryService.getDoctorRequests();
    }
    getMyDoctor(req) {
        return this.directoryService.getMyDoctor(req.user.id);
    }
    getDoctorSlots(doctorId, date) {
        return this.directoryService.getSlots(doctorId, date);
    }
    getSlots(doctorId) {
        return this.directoryService.getSlots(doctorId);
    }
    createDoctor(dto, req) {
        return this.directoryService.createDoctor(dto, req.user.id);
    }
    requestToJoin(dto, req) {
        return this.directoryService.requestToJoin(req.user.id, dto);
    }
    updateDoctorApproval(id, dto, req) {
        return this.directoryService.updateDoctorApproval(id, dto, req.user.id);
    }
    requestDoctorChanges(id, dto, req) {
        return this.directoryService.requestDoctorChanges(id, req.user.id, dto);
    }
    cancelDoctorRequest(req) {
        return this.directoryService.cancelDoctorRequest(req.user.id);
    }
    updateSlotDuration(dto, req) {
        return this.directoryService.updateSlotDuration(req.user.id, dto);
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
    (0, common_1.Post)('branches'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.OWNER),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_branch_dto_1.CreateBranchDto, Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "createBranch", null);
__decorate([
    (0, common_1.Get)('doctors'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiQuery)({ name: 'branchId', required: false }),
    __param(0, (0, common_1.Query)('branchId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getDoctors", null);
__decorate([
    (0, common_1.Get)('doctors/requests'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.OWNER),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getDoctorRequests", null);
__decorate([
    (0, common_1.Get)('doctors/me'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.DOCTOR),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getMyDoctor", null);
__decorate([
    (0, common_1.Get)('doctors/:id/slots'),
    (0, swagger_1.ApiQuery)({ name: 'date', required: false, example: '2026-12-30' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getDoctorSlots", null);
__decorate([
    (0, common_1.Get)('slots'),
    (0, swagger_1.ApiQuery)({ name: 'doctorId', required: false }),
    __param(0, (0, common_1.Query)('doctorId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "getSlots", null);
__decorate([
    (0, common_1.Post)('doctors'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.OWNER),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_doctor_dto_1.CreateDoctorDto, Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "createDoctor", null);
__decorate([
    (0, common_1.Post)('doctors/join-request'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.DOCTOR),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [join_request_dto_1.JoinRequestDto, Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "requestToJoin", null);
__decorate([
    (0, common_1.Patch)('doctors/:id/approval'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.OWNER),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, approval_dto_1.ApprovalDto, Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "updateDoctorApproval", null);
__decorate([
    (0, common_1.Patch)('doctors/:id/request-changes'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.OWNER),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, request_changes_dto_1.RequestChangesDto, Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "requestDoctorChanges", null);
__decorate([
    (0, common_1.Patch)('doctors/me/join-request/cancel'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.DOCTOR),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "cancelDoctorRequest", null);
__decorate([
    (0, common_1.Patch)('doctors/me/slot-duration'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.DOCTOR),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [slot_duration_dto_1.SlotDurationDto, Object]),
    __metadata("design:returntype", void 0)
], DirectoryController.prototype, "updateSlotDuration", null);
exports.DirectoryController = DirectoryController = __decorate([
    (0, swagger_1.ApiTags)('Directory'),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [directory_service_1.DirectoryService])
], DirectoryController);
//# sourceMappingURL=directory.controller.js.map
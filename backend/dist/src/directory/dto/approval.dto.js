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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApprovalDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
class ApprovalDto {
    status;
    roomNumber;
    scheduleStartTime;
    scheduleEndTime;
}
exports.ApprovalDto = ApprovalDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: [client_1.DoctorApprovalStatus.APPROVED, client_1.DoctorApprovalStatus.REJECTED],
    }),
    (0, class_validator_1.IsIn)([client_1.DoctorApprovalStatus.APPROVED, client_1.DoctorApprovalStatus.REJECTED]),
    __metadata("design:type", String)
], ApprovalDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Room 101' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], ApprovalDto.prototype, "roomNumber", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '10:00', description: 'Optional 24h start time override (HH:mm)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: 'scheduleStartTime must be in 24h HH:mm format',
    }),
    __metadata("design:type", String)
], ApprovalDto.prototype, "scheduleStartTime", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '14:00', description: 'Optional 24h end time override (HH:mm)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^([01]\d|2[0-3]):[0-5]\d$/, {
        message: 'scheduleEndTime must be in 24h HH:mm format',
    }),
    __metadata("design:type", String)
], ApprovalDto.prototype, "scheduleEndTime", void 0);
//# sourceMappingURL=approval.dto.js.map
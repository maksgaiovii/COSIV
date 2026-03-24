namespace COSIV.DTOs;

public enum ScheduleSourceType { Task, Video, Book, Rest, DeepWork }

public record AiScheduleSlotDto(
    string StartTime,
    string EndTime,
    string Title,
    string Description,
    string? SourceId,
    ScheduleSourceType SourceType
);

public record AiScheduleResponseDto(
    List<AiScheduleSlotDto> Slots,
    string AiCommentary
);

public record GenerateScheduleRequest(DateTime TargetDate);

public record SyncScheduleRequest(DateTime TargetDate, List<AiScheduleSlotDto> Slots);

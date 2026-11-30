export enum UserRole {
  CANDIDATE = 'candidate',
  BUSINESS = 'business',
  DELIVERY = 'delivery',
  ADMIN = 'admin',
}

export enum VehicleType {
  BIKE = 'bike',
  MOTORCYCLE = 'motorcycle',
  CAR = 'car',
  WALK = 'walk',
}

export enum JobType {
  ONSITE = 'onsite',
  REMOTE = 'remote',
  HYBRID = 'hybrid',
  HOME_SERVICE = 'home_service',
}

export enum JobStatus {
  ACTIVE = 'active',
  FILLED = 'filled',
  CLOSED = 'closed',
}

export enum ApplicationStatus {
  SENT = 'sent',
  REVIEWING = 'reviewing',
  INTERVIEW = 'interview',
  REJECTED = 'rejected',
  ACCEPTED = 'accepted',
}

export enum SubscriptionStatus {
  ACTIVE = 'active',
  PAST_DUE = 'past_due',
  CANCELED = 'canceled',
  EXPIRED = 'expired',
}

export enum NotificationType {
  NEW_APPLICATION = 'new_application',
  STATUS_CHANGE = 'status_change',
  NEW_MESSAGE = 'new_message',
  NEARBY_JOB = 'nearby_job',
  RATING = 'rating',
}

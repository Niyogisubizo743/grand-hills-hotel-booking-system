from django.urls import path

from hotel.views import (
    RoomListView,
    RoomAvailabilityView,
    GuestBookingListCreateView,
    GuestBookingCancelView,
    OccupancyRateView,
)

from hotel.admin_views import (
    AdminOverviewView, AdminBookingListView, AdminBookingDetailView,
    AdminRoomListCreateView, AdminRoomDetailView, AdminGuestListView,
    AdminStaffListView, AdminPaymentListView, AdminPaymentDetailView,
    AdminReportsView, AdminSettingsView, AdminRoomGalleryView,
)
from hotel.admin_management_views import (
    AdminStaffManagementView, AdminStaffDetailView, AdminGuestDetailView,
)
from hotel.receptionist_views import (
    ReceptionistOverviewView,
    ReceptionistBookingListView,
    ReceptionistBookingDetailView,
    ReceptionistBookingStatusView,
    ReceptionistCancelBookingView,
    ReceptionistRoomListView,
    ReceptionistGuestListView,
    ReceptionistGuestDetailView,
    ReceptionistPaymentListView,
    ReceptionistRecordPaymentView,
)


urlpatterns = [
    # Public room and guest booking routes
    path("rooms/", RoomListView.as_view(), name="room-list"),
    path(
        "availability/",
        RoomAvailabilityView.as_view(),
        name="room-availability",
    ),
    path(
        "bookings/",
        GuestBookingListCreateView.as_view(),
        name="guest-bookings",
    ),
    path(
        "bookings/<int:booking_id>/cancel/",
        GuestBookingCancelView.as_view(),
        name="guest-booking-cancel",
    ),

    path("analytics/occupancy/", OccupancyRateView.as_view(), name="occupancy-rate"),

    # Administrator dashboard
    path("admin/overview/", AdminOverviewView.as_view(), name="admin-overview"),
    path("admin/bookings/", AdminBookingListView.as_view(), name="admin-bookings"),
    path("admin/bookings/<int:booking_id>/", AdminBookingDetailView.as_view(), name="admin-booking-detail"),
    path("admin/rooms/", AdminRoomListCreateView.as_view(), name="admin-rooms"),
    path("admin/rooms/<int:room_id>/", AdminRoomDetailView.as_view(), name="admin-room-detail"),
    path("admin/rooms/<int:room_id>/gallery/", AdminRoomGalleryView.as_view(), name="admin-room-gallery"),
    path("admin/guests/", AdminGuestListView.as_view(), name="admin-guests"),
    path("admin/guests/<uuid:guest_id>/", AdminGuestDetailView.as_view(), name="admin-guest-detail"),
    path("admin/staff/", AdminStaffManagementView.as_view(), name="admin-staff"),
    path("admin/staff/manage/", AdminStaffManagementView.as_view(), name="admin-staff-management"),
    path("admin/staff/<uuid:staff_id>/", AdminStaffDetailView.as_view(), name="admin-staff-detail"),
    path("admin/payments/", AdminPaymentListView.as_view(), name="admin-payments"),
    path("admin/payments/<int:payment_id>/", AdminPaymentDetailView.as_view(), name="admin-payment-detail"),
    path("admin/reports/", AdminReportsView.as_view(), name="admin-reports"),
    path("admin/settings/", AdminSettingsView.as_view(), name="admin-settings"),

    # Receptionist dashboard
    path(
        "receptionist/overview/",
        ReceptionistOverviewView.as_view(),
        name="receptionist-overview",
    ),
    path(
        "receptionist/bookings/",
        ReceptionistBookingListView.as_view(),
        name="receptionist-bookings",
    ),
    path(
        "receptionist/bookings/<int:booking_id>/",
        ReceptionistBookingDetailView.as_view(),
        name="receptionist-booking-detail",
    ),
    path(
        "receptionist/bookings/<int:booking_id>/status/",
        ReceptionistBookingStatusView.as_view(),
        name="receptionist-booking-status",
    ),
    path(
        "receptionist/bookings/<int:booking_id>/cancel/",
        ReceptionistCancelBookingView.as_view(),
        name="receptionist-booking-cancel",
    ),
    path(
        "receptionist/bookings/<int:booking_id>/payment/",
        ReceptionistRecordPaymentView.as_view(),
        name="receptionist-record-payment",
    ),
    path(
        "receptionist/rooms/",
        ReceptionistRoomListView.as_view(),
        name="receptionist-rooms",
    ),
    path(
        "receptionist/guests/",
        ReceptionistGuestListView.as_view(),
        name="receptionist-guests",
    ),
    path(
        "receptionist/guests/<uuid:guest_id>/",
        ReceptionistGuestDetailView.as_view(),
        name="receptionist-guest-detail",
    ),
    path(
        "receptionist/payments/",
        ReceptionistPaymentListView.as_view(),
        name="receptionist-payments",
    ),
]
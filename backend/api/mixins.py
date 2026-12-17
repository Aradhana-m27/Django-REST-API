from rest_framework import permissions
from .permissions import IsStaffEditorPermission

class StaffEditorPermissionMixin:
    permission_classes = [permissions.IsAdminUser, IsStaffEditorPermission]

class UserQuerySetMixin:
    user_field = "user"

    def get_queryset(self, *args, **kwargs):
        qs = super().get_queryset(*args, **kwargs)
        user = self.request.user
        if user.is_superuser:
            return qs
        return qs.filter(**{self.user_field: user})
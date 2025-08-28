from rest_framework import permissions

from socialapp.middleware import TokenLoginSignalMiddleware


#Người chủ comments được quyền xóa và sửa
class OwnerPerms(permissions.IsAuthenticated):
    def has_object_permission(self, request, view, instance):
        return super().has_permission(request, view) and request.user == instance.user

class PostOwnerPermsToCmt(permissions.IsAuthenticated):
    def has_object_permission(self, request, view, obj):
        # Chỉ chủ bài viết mới có quyền xóa comment trên bài viết của mình
        return super().has_permission(request, view) and request.user == obj.post.user

class IsSuperUser(permissions.BasePermission):
    """
    Cho phép truy cập API chỉ cho superuser.
    """
    def has_permission(self, request, view):
        # Kiểm tra xem người dùng đã xác thực chưa
        print(
            f"IsSuperUser check: authenticated={request.user.is_authenticated}, superuser={request.user.is_superuser}")
        if not request.user.is_authenticated:
            return False
        # Kiểm tra xem người dùng có phải là superuser không
        return request.user.is_superuser
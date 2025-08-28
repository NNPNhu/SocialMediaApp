# middleware.py
from django.contrib.auth.signals import user_logged_in
from django.contrib.auth.models import User
from django.utils.timezone import now

class TokenLoginSignalMiddleware:
    """
    Middleware để tự động gọi tín hiệu `user_logged_in` khi người dùng đã đăng nhập qua token.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        # Kiểm tra nếu request đã được xác thực và có người dùng
        if request.user.is_authenticated:
            # Gửi tín hiệu user_logged_in
            user_logged_in.send(sender=User.__class__, request=request, user=request.user)

        return response

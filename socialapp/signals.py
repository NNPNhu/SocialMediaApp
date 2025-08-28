from django.contrib.auth.signals import user_logged_in
from django.dispatch import receiver
from django.core.exceptions import ValidationError

@receiver(user_logged_in)
def user_logged_in_handler(sender, request, user, **kwargs):
    try:
        print(user.password_changed_at)

        user.check_and_deactivate_user()
    except ValidationError as e:
        # Nếu tài khoản bị vô hiệu hóa, sẽ trả lỗi và thông báo
        raise ValidationError(str("Tài khoản bị vô hiệu hóa" + e))

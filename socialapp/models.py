from django.contrib.auth.hashers import check_password
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import send_mail
from django.utils import timezone
from datetime import timedelta

from django.db import models
from django.contrib.auth.models import AbstractUser, Group
from ckeditor.fields import RichTextField
from cloudinary.models import CloudinaryField
from rest_framework.exceptions import ValidationError

from socialmedia.settings import EMAIL_HOST_USER


class User(AbstractUser):
    avatar = CloudinaryField(null=True)
    cover=  CloudinaryField(null=True)
    student_id = models.CharField(max_length=10, unique=True, null=True, blank=True)  # Trường mã số sinh viên
    is_teacher = models.BooleanField(default=False)
    password_changed_at = models.DateTimeField(null=True, blank=True)


    def is_password_expired(self):
        """Kiểm tra xem mật khẩu đã hết hạn chưa."""
        if check_password('ou@123', self.password):  # Sử dụng check_password để so sánh mật khẩu mã hóa
            if self.password_changed_at:
                return timezone.now() - self.password_changed_at > timedelta(hours=24)
        else:
            return False
    # Tron

    def check_and_deactivate_user(user):
        print(user.password_changed_at)

        # Kiểm tra nếu mật khẩu đã hết hạn
        if user.is_password_expired():
            # Nếu mật khẩu đã hết hạn và tài khoản đang hoạt động
            if user.is_active:
                user.is_active = False  # Đặt trạng thái tài khoản thành không hoạt động
                user.save()  # Lưu thay đổi
                raise ValidationError(
                    "Your account has been deactivated because you didn't change your password within 24 hours.")
        else:
            # Nếu mật khẩu vẫn còn hiệu lực, đảm bảo tài khoản là active
            if not user.is_active:
                user.is_active = True
                user.save()

    def reset_password_expiration(self):
        """Reset lại thời gian mật khẩu"""
        if check_password('ou@123', self.password):  # Sử dụng check_password để so sánh mật khẩu mã hóa
            self.password_changed_at = timezone.now()
            self.save()

    def __str__(self):
        return self.username

class Base(models.Model):
    class Meta:
        abstract= True

    created_date = models.DateTimeField(auto_now_add=True)
    updated_date = models.DateTimeField(auto_now=True)
    active = models.BooleanField(default=True)


class Post(Base):#moi nguoi duoc tao
    class Meta:
        ordering=["-created_date"]

    title = models.CharField(max_length=100, null=False)
    image = CloudinaryField(null=True)
    content = models.TextField(null=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=False, default=1)  # Cung cấp ID của người dùng mặc định
    locked = models.BooleanField(default=False)  # Thêm thuộc tính 'locked'

    def __str__(self):
        username = getattr(self.user, 'username', 'No User')  # Nếu không có user, trả về 'No User'
        return f'Post by {username} about {self.title}'


# class AdminOwner(models.Model):
#     owner= models.ForeignKey(User, on_delete=models.SET_NULL, null=True, unique=True)



class Notification(Base):
    title = models.CharField(max_length=100, null=False)
    image = CloudinaryField(null=True)
    content = RichTextField()
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)  # user có thể là NULL nếu gửi cho tất cả người dùng
    groups = models.ManyToManyField('auth.Group', blank=True)  # nhóm người nhận thông báo
    is_all_users = models.BooleanField(default=False)  # Có gửi cho tất cả người dùng không

    def __str__(self):
        return self.title

    import logging

    logger = logging.getLogger(__name__)

    def send_notification(self):
        if self.is_all_users:
            users = User.objects.all()
        else:
            users = self.groups.values_list('user', flat=True)
            users = User.objects.filter(id__in=users)

        users = users.distinct()

        print(f"Sending notification to {len(users)} users")

        for user in users:
            print(f"Sending email to {user.email}")
            send_mail(
                subject=self.title,
                message=self.content,
                from_email=EMAIL_HOST_USER,
                recipient_list=[user.email],
                fail_silently=False,
            )


class Tag(Base):
    name = models.CharField(max_length=50, unique=True)

class PostSurvey(Base):#bai dang dang khao sat, chi co admin
    title = models.ManyToManyField('Tag')
    user = models.ForeignKey(User, on_delete=models.CASCADE, default=1, null=True)  # nguoi dung bi xoa thi bai dang xoa theo,

class Question(models.Model):
    post_survey = models.OneToOneField(PostSurvey, on_delete=models.CASCADE, related_name='question')
    content = models.TextField()

    def __str__(self):
        return self.content


class Answer(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='answers')
    answer = models.TextField(default='1')  # Câu trả lời dạng text (có thể là câu trả lời do admin cung cấp sẵn)

    def __str__(self):
        return self.answer

class UserResponse(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    answer = models.ForeignKey(Answer, on_delete=models.CASCADE)
    timestamp = models.DateTimeField(auto_now_add=True)  # Thời gian trả lời

class Interaction(Base):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, default=1)

    class Meta:
        abstract = True


class Comment(Interaction):
    content = models.CharField(max_length=255, null=False)

class Like(Interaction):
    class Meta:
        unique_together = ('user', 'post')

class Haha(Interaction):
    class Meta:
        unique_together = ('user', 'post')

class Heart(Interaction):
    class Meta:
        unique_together = ('user', 'post')

    #class Group(models.Model): #nhieu member
   # member=models.ForeignKey(User, on_delete=models.SET_NULL, null=True)


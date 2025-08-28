from django.contrib.auth.models import Group
from django.utils import timezone  # Đảm bảo nhập đúng

from django.template.context_processors import request
from rest_framework.exceptions import ValidationError

from socialapp.models import Post, Notification, User, Comment, Like, Haha, Heart, PostSurvey, Answer, Question, Tag
from rest_framework import serializers
from socialapp.models import User



class BaseSerializer(serializers.ModelSerializer):
    # image = serializers.SerializerMethodField(source='image')
    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['image'] = instance.image.url if instance.image else ''
        return data
    #
    # def get_image(self, post):
    #     if post.image.name.startswith("http"):
    #         return post.image.name
    #     if post.image:
    #         request = self.context.get('request')
    #         return request.build_absolute_uri('/static/%s' % post.image.name)

class PostSerializer(BaseSerializer):
    class Meta:
        model = Post
        fields = ['id', 'title', 'user', 'content', 'created_date', 'updated_date','image']


    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['image'] = instance.image.url if instance.image else ''
        return data



class NotificationSerializer(serializers.ModelSerializer):
    groups = serializers.PrimaryKeyRelatedField(queryset=Group.objects.all(), many=True, required=False)
    is_all_users = serializers.BooleanField(required=False)


    class Meta:
        model = Notification
        fields = ['id', 'title', 'image', 'content', 'user', 'groups', 'is_all_users','created_date','updated_date']

    def create(self, validated_data):
        groups = validated_data.pop('groups', None)  # Lấy danh sách nhóm (nếu có)
        notification = Notification.objects.create(**validated_data)

        # Nếu có nhóm, gán nhóm cho thông báo
        if groups:
            notification.groups.set(groups)

        # Gửi thông báo (nếu cần)
        # notification.send_notification()

        return notification

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['image'] = instance.image.url if instance.image else ''
        return data




class UserSerializer(serializers.ModelSerializer):
    student_id = serializers.CharField(required=False)  # student_id không bắt buộc cho superuser và is_teacher

    def create(self, validated_data):
        from socialapp.views import send_account_details

        # Kiểm tra nếu là superuser hoặc is_teacher thì không cần nhập student_id
        if not self.context['request'].user.is_superuser or not validated_data.get('is_teacher', False):
            if 'student_id' not in validated_data:
                raise serializers.ValidationError({"student_id": "This field is required."})

        # Nếu không phải là superuser hoặc is_teacher, thì mặc định is_active = False
        if not validated_data.get('is_teacher', False) and not validated_data.get('is_superuser', False):
            validated_data['is_active'] = False

        # Nếu là giảng viên (is_teacher=True), tự động gán mật khẩu mặc định và không yêu cầu mật khẩu từ client
        if validated_data.get('is_teacher', False):
            validated_data['password'] = 'ou@123'  # Đặt mật khẩu mặc định cho giảng viên

        # Tạo người dùng mới (không gán nhóm ngay lúc tạo)
        user = User(**validated_data)

        # Kiểm tra nếu là giảng viên, thiết lập mật khẩu mặc định và gửi thông tin tài khoản qua email
        if validated_data.get('is_teacher', True):
            user.set_password('ou@123')  # Sử dụng set_password để mã hóa mật khẩu
            user.password_changed_at = timezone.now()  # Đặt thời gian thay đổi mật khẩu
            user.is_active = True  # Giảng viên có thể hoạt động ngay lập tức
            user.is_staff = True  # Đặt giảng viên là nhân viên (staff)

            # Gửi thông tin tài khoản qua email cho giảng viên
            send_account_details(user.email, user.username, 'ou@123')

        else:
            # Nếu không phải là giảng viên, gán mật khẩu từ validated_data
            user.set_password(user.password)
        # Lưu người dùng vào cơ sở dữ liệu
        user.save()

        # Gán nhóm (nếu có) sau khi người dùng đã được tạo
        # if groups is not None:
        #     user.groups.set(groups)  # Gán nhóm cho người dùng (set() sẽ thay thế mọi nhóm hiện tại)

        return user

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['avatar'] = instance.avatar.url if instance.avatar else ''
        data['cover'] = instance.cover.url if instance.cover else ''

        return data


    def update(self, instance, validated_data):
        """Chỉ cho phép cập nhật is_active thành True."""
        if validated_data.get('is_active') is not None:
            instance.is_active = True
            instance.save()
        return instance

    class Meta:
        model = User
        fields = ['id', 'username', 'password', 'first_name', 'last_name', 'avatar', 'student_id', 'is_active',
                  'is_teacher','is_superuser', 'cover',  'email']
        extra_kwargs = {
            'password': {
                'write_only': True
            },
            'is_active': {'read_only': True},  # Không cho phép ghi trực tiếp is_active từ ngoài
        }


def check_password_expiration(user):
    """Kiểm tra và vô hiệu hóa tài khoản nếu mật khẩu vẫn là mặc định và đã hết hạn"""
    if user.password == 'ou@123' and user.is_password_expired():
        user.is_active = False
        user.save()
        raise ValidationError(
            "Your account has been deactivated because you didn't change your password within 24 hours."
        )


class ResetPasswordExpirationSerializer(serializers.Serializer):
    user_id = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())

    def validate_user_id(self, value):
        """Kiểm tra xem người dùng có tồn tại và không bị vô hiệu hóa không"""
        return value


class CommentSerializer(serializers.ModelSerializer):
    user= UserSerializer()

    class Meta:
        model=Comment
        fields='__all__'


class LikeSerializer(serializers.ModelSerializer):
    user= UserSerializer()

    class Meta:
        model=Like
        fields='__all__'


class HahaSerializer(serializers.ModelSerializer):
    user= UserSerializer()

    class Meta:
        model=Haha
        fields='__all__'


class HeartSerializer(serializers.ModelSerializer):
    user= UserSerializer()

    class Meta:
        model=Heart
        fields='__all__'

class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name']

class PostSurveySerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source='user.username')
    class Meta:
        model = PostSurvey
        fields = ['id', 'title','user', 'created_date']


class AnswerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Answer
        fields = ['id', 'answer']
    #
    # def validate(self, attrs):
    #     # Nếu có trường is_correct, thì trường answer_text phải là null
    #     if attrs.get('is_correct') is not None and attrs.get('answer') is not None:
    #         raise serializers.ValidationError("Only one of 'answer_text' or 'is_correct' can be provided.")
    #     # Nếu có trường answer_text, thì trường is_correct phải là null
    #     if attrs.get('answer') is not None and attrs.get('is_correct') is not None:
    #         raise serializers.ValidationError("Only one of 'answer_text' or 'is_correct' can be provided.")
    #     return attrs


class QuestionSerializer(serializers.ModelSerializer):
    answers = AnswerSerializer(many=True, read_only=True)  # Liên kết các câu trả lời với câu hỏi

    class Meta:
        model = Question
        fields = ['id', 'content', 'answers']


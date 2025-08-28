from datetime import datetime

from django.contrib.auth.decorators import login_required
import json
from django.db.models import Count
from django.db.models.functions import TruncYear, TruncMonth, TruncQuarter
from django.shortcuts import render
from django.http import HttpResponse
from django.template import context
from rest_framework import viewsets, generics, permissions
from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.generics import UpdateAPIView
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied  # Đảm bảo import đúng

from socialmedia import serializers, perms
from socialapp.models import Post, Notification, User, Comment, Like, Haha, Heart, PostSurvey, Answer, Question, \
    UserResponse
from django.core.mail import send_mail, BadHeaderError
from django.conf import settings
from django.contrib.auth import authenticate
from django.core.exceptions import ValidationError
from django.shortcuts import render, redirect

from socialmedia.perms import OwnerPerms, IsSuperUser, PostOwnerPermsToCmt
from .models import User
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import User
from socialmedia.serializers import ResetPasswordExpirationSerializer, PostSerializer, LikeSerializer, HahaSerializer, \
    HeartSerializer, PostSurveySerializer, AnswerSerializer, QuestionSerializer, NotificationSerializer, UserSerializer
import logging
from rest_framework.parsers import MultiPartParser, FormParser


logger = logging.getLogger(__name__)


def index(request):
    return render(request, template_name='index.html', context={
        'name': 'Phuong Nhu'
    })


class PostViewSet(viewsets.ViewSet, generics.ListAPIView, generics.CreateAPIView, generics.UpdateAPIView,
                  generics.DestroyAPIView):
    queryset = Post.objects.all()
    serializer_class = serializers.PostSerializer
    parser_classes = (MultiPartParser, FormParser)


    def get_permissions(self):
        print(f"Checking permissions for {self.action} action")
        print(f"User: {self.request.user}")
        if self.request.method == 'POST' and (self.action in ['get_comments', 'lock_comments', 'open_comments']):
            return [permissions.IsAuthenticated()]

        elif self.action in ['update', 'partial_update']:
            return [OwnerPerms()]

        elif self.action in ['destroy', 'create']:
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        print(f"Attempting to delete Post: {instance}, owned by: {instance.user}")

        # Kiểm tra quyền trước khi xóa
        if request.user.is_superuser or request.user == instance.user:
            self.perform_destroy(instance)
            return Response(status=status.HTTP_204_NO_CONTENT)
        else:
            return Response({'detail': 'You do not have permission to perform this action.'},
                            status=status.HTTP_403_FORBIDDEN)

    def perform_create(self, serializer):
        # Thực hiện tạo bài viết (nếu cần)
        serializer.save(user=self.request.user)  # Gán người tạo bài viết là người dùng hiện tại

    @action(methods=['get', 'post'], detail=True, url_path='comments')
    def get_comments(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)  # Lấy bài viết từ pk, không kiểm tra quyền chủ bài viết
        except Post.DoesNotExist:
            return Response({'detail': 'No Post matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        if request.method.__eq__('POST'):
            if post.locked:
                return Response({'detail': 'Cannot add new comments to this post.'},
                                status=status.HTTP_400_BAD_REQUEST)
            else:
                content = request.data.get('content')
                c = Comment.objects.create(content=content, user=request.user, post=self.get_object())
                return Response(serializers.CommentSerializer(c).data)

        else:
            comments = post.comment_set.select_related('user').filter(active=True)

        return Response(serializers.CommentSerializer(comments, many=True).data)

    @action(methods=['get'], detail=True, url_path='interacted-users')
    def get_interacted_users(self, request, pk):
        try:
            post = Post.objects.get(pk=pk)  # Lấy bài viết từ pk
        except Post.DoesNotExist:
            return Response({'detail': 'No Post matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        # Lấy danh sách người dùng đã thích, haha, heart bài viết
        likes = Like.objects.filter(post=post).select_related('user')
        hahas = Haha.objects.filter(post=post).select_related('user')
        hearts = Heart.objects.filter(post=post).select_related('user')

        # Tạo danh sách người dùng cho từng loại tương tác
        liked_users = [like.user.username for like in likes]
        haha_users = [haha.user.username for haha in hahas]
        heart_users = [heart.user.username for heart in hearts]

        # Gom lại thành một đối tượng duy nhất để trả về
        interacted_users = {
            'likes': liked_users,
            'hahas': haha_users,
            'hearts': heart_users
        }

        return Response(interacted_users, status=status.HTTP_200_OK)

    @action(methods=['get', 'post'], detail=True, url_path='likes')
    def get_liked_users(self, request, pk):
        return self.handle_interaction(request, pk, Like, LikeSerializer)

    @action(methods=['get', 'post'], detail=True, url_path='hahas')
    def get_haha_users(self, request, pk):
        return self.handle_interaction(request, pk, Haha, HahaSerializer)

    @action(methods=['get', 'post'], detail=True, url_path='hearts')
    def get_heart_users(self, request, pk):
        return self.handle_interaction(request, pk, Heart, HeartSerializer)

    def handle_interaction(self, request, pk, interaction_model, serializer_class):
        try:
            post = Post.objects.get(pk=pk)  # Lấy bài viết từ pk
        except Post.DoesNotExist:
            return Response({'detail': 'No Post matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        if request.method == 'POST':
            # Kiểm tra nếu người dùng đã tương tác với bài viết này
            existing_interaction = interaction_model.objects.filter(user=request.user, post=post).first()

            if existing_interaction:
                # Nếu đã tương tác, xóa bản ghi cũ (un-interact)
                existing_interaction.delete()
                return Response({'detail': 'You have successfully un-interacted with this post.'},
                                status=status.HTTP_204_NO_CONTENT)
            else:
                # Nếu chưa tương tác, tạo bản ghi mới
                interaction = interaction_model.objects.create(user=request.user, post=post)
                return Response(serializer_class(interaction).data, status=status.HTTP_201_CREATED)

        else:
            # Lấy danh sách tất cả người dùng đã tương tác với bài viết này
            interactions = interaction_model.objects.filter(post=post).select_related('user')
            interacted_users = [interaction.user.username for interaction in interactions]

            return Response({'interacted_users': interacted_users}, status=status.HTTP_200_OK)

    #
    # @action(methods=['get', 'post'], detail=True, url_path='likes')
    # def get_liked_users(self, request, pk):
    #     try:
    #         post = Post.objects.get(pk=pk)  # Lấy bài viết từ pk
    #     except Post.DoesNotExist:
    #         return Response({'detail': 'No Post matches the given query.'}, status=status.HTTP_404_NOT_FOUND)
    #     if request.method == 'POST':
    #         # Kiểm tra nếu người dùng đã like bài viết này
    #         existing_like = Like.objects.filter(user=request.user, post=post).first()
    #
    #         if existing_like:
    #             # Nếu đã like, xóa bản ghi like cũ (unlike)
    #             existing_like.delete()
    #             return Response({'detail': 'You have successfully unliked this post.'},
    #                             status=status.HTTP_204_NO_CONTENT)
    #         else:
    #             # Nếu chưa like, tạo bản ghi like mới
    #             like = Like.objects.create(user=request.user, post=post)
    #             return Response(LikeSerializer(like).data, status=status.HTTP_201_CREATED)
    #
    #     else:
    #         # Lấy danh sách tất cả người dùng đã like bài viết này
    #         likes = Like.objects.filter(post=post).select_related('user')
    #         liked_users = [like.user.username for like in likes]
    #
    #     return Response({'liked_users': liked_users}, status=status.HTTP_200_OK)
    #

    @action(methods=['post'], detail=True, url_path='lock-comments')
    def lock_comments(self, request, pk=None):
        post = self.get_object()

        # Khóa bình luận của bài viết bằng cách thay đổi thuộc tính 'locked' của bài viết
        post.locked = True
        post.save()

        return Response({'detail': 'Comments have been locked for this post. No new comments can be added.'},
                        status=status.HTTP_200_OK)

    @action(methods=['post'], detail=True, url_path='open-comments')
    def open_comments(self, request, pk=None):
        post = self.get_object()

        # Khóa bình luận của bài viết bằng cách thay đổi thuộc tính 'locked' của bài viết
        post.locked = False
        post.save()

        return Response({'detail': 'Comments have been unlocked for this post. Now new comments can be added.'},
                        status=status.HTTP_200_OK)

    def get_queryset(self):
        # user = self.request.user  # Lấy người dùng từ request
        # return Post.objects.filter(user=user)
        return Post.objects.all()  # Không giới hạn bài viết chỉ của người dùng hiện tại

    # class UserViewSet(viewsets.ViewSet, generics.CreateAPIView):


#     queryset = User.objects.filter(is_active=True)
#     serializer_class=serializers.UserSerializer
#
#     @action(methods=['get'], url_path='current-user', detail=False, permission_classes=[permissions.IsAuthenticated])
#     def get_user(self, request):
#         return Response(serializers.UserSerializer(request.user).data)
#     #


class NotificationViewSet(viewsets.ModelViewSet, generics.ListAPIView):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    parser_classes = (MultiPartParser, FormParser)

    def perform_create(self, serializer):
        # Chắc chắn rằng chỉ superuser mới có quyền tạo thông báo
        if self.request.user.is_superuser:  # Kiểm tra xem người dùng có phải là superuser không
            notification = serializer.save()
            notification.send_notification()
        else:
            raise PermissionDenied("You do not have permission to create notifications.")

class UserViewSet(viewsets.ViewSet, generics.CreateAPIView, generics.ListAPIView):
    serializer_class = serializers.UserSerializer
    parser_classes = (MultiPartParser, FormParser)

    def get_queryset(self):
        return User.objects.filter(is_teacher=True, is_active=False)

        # Lấy thông tin người dùng theo user_id
    @action(methods=['get'], url_path='get-user/(?P<user_id>\d+)', detail=False)
    def get_user_by_id(self, request, user_id=None):
        try:
            user = User.objects.get(id=user_id)
            return Response(UserSerializer(user).data)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

    @action(methods=['get'], url_path='current-user', detail=False, permission_classes=[IsAuthenticated])
    def get_user(self, request):
        return Response(serializers.UserSerializer(request.user).data)

    # Hành động cho phép admin kích hoạt người dùng (set is_active = True)
    @action(methods=['post'], url_path='activate-user/(?P<user_id>\d+)', detail=False, permission_classes=[IsAdminUser])
    def activate_user(self, request, user_id=None):
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        # Chỉ cập nhật trạng thái is_active khi nó là False
        if not user.is_active:
            user.is_active = True
            user.save()
            return Response({"detail": "User has been activated."}, status=status.HTTP_200_OK)
        else:
            return Response({"detail": "User is already active."}, status=status.HTTP_400_BAD_REQUEST)

    @action(methods=['get'], url_path='profile', detail=False, permission_classes=[IsAuthenticated])
    def profile(self, request):
        # Lọc bài viết của người dùng và sắp xếp theo thời gian
        if not request.user.is_authenticated:
            raise AuthenticationFailed('User is not authenticated.')

        posts = Post.objects.filter(user=request.user).order_by('-created_date')

        # Dữ liệu profile người dùng
        user_data = {
            'avatar': request.user.avatar.url if request.user.avatar else None,
            'cover': request.user.cover.url if request.user.cover else None,
            'posts': PostSerializer(posts, many=True).data,
        }
        # context = {
        #     'user': request.user,  # Truyền đối tượng người dùng vào context
        #     'posts': posts,  # Truyền danh sách bài viết vào context
        # }

        # return render(request, 'profile.html', context)

        return Response(user_data)

class CommentViewSet(viewsets.ViewSet, generics.DestroyAPIView, generics.UpdateAPIView):
    queryset = Comment.objects.filter(active=True)
    serializer_class = serializers.CommentSerializer
    # permission_classes = [perms.OwnerPerms, perms.PostOwnerPerms]
    # Áp dụng cả 2 permission class cho các hành động
    permission_classes = [perms.OwnerPerms, PostOwnerPermsToCmt]  # Bắt buộc phải xác thực
    from rest_framework.permissions import IsAuthenticated

    def get_permissions(self):
        print(f"Checking permissions for {self.action} action")

        if self.action in ['update', 'partial_update']:
            self.permission_classes = [perms.OwnerPerms]
        elif self.action == 'destroy':
            self.permission_classes = [perms.OwnerPerms | perms.PostOwnerPermsToCmt]

        return super().get_permissions()

    def get_object(self):
        obj = super().get_object()
        print(f"Retrieved comment ID: {obj.id}, owned by user ID: {obj.user.id}")
        return obj


class LikeViewSet(viewsets.ViewSet, generics.DestroyAPIView):
    queryset = Like.objects.all
    serializer_class = serializers.LikeSerializer
    permission_classes = [perms.OwnerPerms]


class HahaViewSet(viewsets.ViewSet, generics.DestroyAPIView):
    queryset = Like.objects.all
    serializer_class = serializers.LikeSerializer
    permission_classes = [perms.OwnerPerms]


class HeartViewSet(viewsets.ViewSet, generics.DestroyAPIView):
    queryset = Like.objects.all
    serializer_class = serializers.LikeSerializer
    permission_classes = [perms.OwnerPerms]


class PostSurveyViewSet(viewsets.ModelViewSet, generics.ListAPIView):
    queryset = PostSurvey.objects.prefetch_related('title').filter(active=True)
    serializer_class = PostSurveySerializer

    # permission_classes = [permissions.IsAdminUser]

    def get_permissions(self):
        if (self.action in ['get_or_create_question'] and self.request.method in ['POST'] and self.action in [
            'add_answer']):
            return [permissions.IsAdminUser()]

        return [permissions.IsAuthenticated()]

    @action(methods=['get', 'post'], detail=True, url_path='question')
    def get_or_create_question(self, request, pk=None):
        try:
            survey = PostSurvey.objects.get(pk=pk)  # Lấy bài khảo sát từ pk
        except PostSurvey.DoesNotExist:
            return Response({'detail': 'No Survey matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        if request.method == 'GET':
            # Truy vấn danh sách câu hỏi của bài khảo sát này
            questions = survey.questions.all()  # 'questions' là related_name cho ForeignKey
            if not questions:
                return Response({'detail': 'No question found for this survey.'}, status=status.HTTP_404_NOT_FOUND)

            serializer = QuestionSerializer(questions, many=True)  # Trả về nhiều câu hỏi
            return Response(serializer.data)

        if request.method == 'POST':
            # Tạo mới câu hỏi cho bài khảo sát
            content = request.data.get('content')
            if content:
                question = Question.objects.create(content=content, post_survey=survey)
                return Response(QuestionSerializer(question).data, status=status.HTTP_201_CREATED)
            else:
                return Response({'detail': 'Content for the question is required.'}, status=status.HTTP_400_BAD_REQUEST)

    @action(methods=['post'], detail=True, url_path='add-answer')
    def add_answer(self, request, pk=None):
        # Bước 1: Lấy Survey từ ID pk
        try:
            survey = PostSurvey.objects.get(pk=pk)
        except PostSurvey.DoesNotExist:
            return Response({'detail': 'No Survey matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        # Bước 2: Lấy câu hỏi liên kết với survey (giả sử chỉ có 1 câu hỏi)
        try:
            question = Question.objects.get(post_survey=survey)
        except Question.DoesNotExist:
            return Response({'detail': 'No question matches the given query for this survey.'},
                            status=status.HTTP_404_NOT_FOUND)

        # Bước 3: Lấy câu trả lời từ request data
        answer = request.data.get('answer')  # Câu trả lời người dùng chọn (dạng text)

        # Bước 4: Kiểm tra xem câu trả lời đã được chọn chưa
        if not answer:
            return Response({'detail': 'Answer is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Bước 5: Lưu câu trả lời vào database
        answer_obj = Answer.objects.create(question=question, answer=answer)

        return Response({'message': 'Answer submitted successfully.'}, status=status.HTTP_201_CREATED)

    @action(methods=['post'], detail=True, url_path='answers/(?P<answer_pk>[^/.]+)')
    def select_answer(self, request, pk=None, answer_pk=None):
        try:
            survey = PostSurvey.objects.get(pk=pk)
        except PostSurvey.DoesNotExist:
            return Response({'detail': 'No Survey matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        # Kiểm tra xem câu trả lời có tồn tại không
        try:
            answer = Answer.objects.get(pk=answer_pk, question__post_survey=survey)
        except Answer.DoesNotExist:
            return Response({'detail': 'No valid answer matches the given query for this survey.'},
                            status=status.HTTP_404_NOT_FOUND)

        # Kiểm tra xem người dùng đã chọn câu trả lời này chưa
        user_response = UserResponse.objects.filter(user=request.user, answer=answer).first()

        if user_response:
            # Nếu đã chọn, xóa sự lựa chọn
            user_response.delete()
            return Response({'message': 'Your answer has been removed successfully.'},
                            status=status.HTTP_204_NO_CONTENT)
        else:
            # Nếu chưa chọn, lưu câu trả lời của người dùng vào UserResponse
            UserResponse.objects.create(user=request.user, answer=answer)
            return Response({'message': 'Answer submitted successfully.'}, status=status.HTTP_201_CREATED)

    @action(methods=['get'], detail=True, url_path='answers')
    def get_answers(self, request, pk=None):
        try:
            # Lấy bài khảo sát từ pk
            survey = PostSurvey.objects.get(pk=pk)
        except PostSurvey.DoesNotExist:
            return Response({'detail': 'No Survey matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

        # Lấy câu hỏi liên kết với bài khảo sát (vì chỉ có một câu hỏi)
        question = survey.question
        if not question:
            return Response({'detail': 'No question found for this survey.'}, status=status.HTTP_404_NOT_FOUND)

        # Lấy tất cả các câu trả lời cho câu hỏi này
        answers = Answer.objects.filter(question=question)

        # Dùng AnswerSerializer để trả về các câu trả lời
        serializer = AnswerSerializer(answers, many=True)

        return Response({
            'question': question.content,
            'answers': serializer.data
        })
    @action(methods=['get'], detail=True, url_path='survey-statistics')
    def survey_statistics(self, request, pk=None):
        try:
            survey = PostSurvey.objects.get(pk=pk)
        except PostSurvey.DoesNotExist:
            return Response({'detail': 'No Survey matches the given query.'}, status=status.HTTP_404_NOT_FOUND)

            # Lấy câu hỏi duy nhất của khảo sát này (vì OneToOneField chỉ có 1 câu hỏi)
        question = survey.question

        # Tính thống kê cho các câu trả lời
        answer_counts = Answer.objects.filter(question=question) \
            .values('answer') \
            .annotate(count=Count('userresponse')) \
            .order_by('answer')  # Sắp xếp theo câu trả lời

        total_answers = answer_counts.aggregate(total=Count('userresponse'))['total'] or 0

        answer_stats = {}
        for answer in answer_counts:
            answer_content = answer['answer']
            count = answer['count']
            percentage = (count / total_answers * 100) if total_answers > 0 else 0
            answer_stats[answer_content] = {
                'count': count,
                'percentage': f"{percentage:.2f}%"
            }

        # Trả về thông tin thống kê
        statistics = [{
            'question': question.content,
            'answer_stats': answer_stats
        }]

        return Response(statistics)


# class QuestionViewSet(viewsets.ModelViewSet):
#     queryset = Question.objects.all()
#     serializer_class = QuestionSerializer
#     permission_classes = [IsAdminUser]  # Chỉ admin có quyền tạo câu hỏi
#     @action(detail=False, methods=['post'], url_path='create/(?P<postsurvey_id>\d+)')
#
#     def perform_create(self, serializer):
#         # Lấy bài khảo sát từ URL để gán câu hỏi cho khảo sát đó
#         survey = PostSurvey.objects.get(id=self.kwargs['postsurvey_id'])
#         serializer.save(survey=survey)
#
# class AnswerViewSet(viewsets.ModelViewSet):
#     queryset = Answer.objects.all()
#     serializer_class = AnswerSerializer
#
#     def perform_create(self, serializer):
#         # Lưu câu trả lời (text hoặc đúng/sai) cho câu hỏi
#         question = Question.objects.get(id=self.kwargs['question_id'])
#         serializer.save(question=question)

# Hàm gửi email tài khoản cho giảng viên
def send_account_details(email, username, password):
    # Thông báo cho giảng viên qua email
    subject = 'Your Account Details for Social Media Platform'
    message = f"""
        Dear Lecturer,

        Your account has been successfully created. Here are your login details:

        Username: {username}
        Password: {password}

        Please log in and change your password as soon as possible.

        Best regards,
        Admin
        """
    send_mail(
        subject,
        message,
        settings.EMAIL_HOST_USER,  # Email gửi từ
        [email],  # Email người nhận
        fail_silently=False,
    )




class ResetPasswordExpirationView(APIView):
    permission_classes = [IsAdminUser]  # Chỉ admin mới có thể reset thời gian mật khẩu

    def post(self, request):
        # Kiểm tra dữ liệu đầu vào
        serializer = ResetPasswordExpirationSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user_id']

            # Nếu người dùng đã bị vô hiệu hóa, kích hoạt lại tài khoản và reset thời gian mật khẩu
            if not user.is_active:
                user.is_active = True  # Kích hoạt lại tài khoản
                user.password_changed_at = timezone.now()  # Reset thời gian mật khẩu
                user.save()  # Lưu thay đổi vào cơ sở dữ liệu

            return Response(
                {"message": "Tài khoản đã được reset thời gian thay đổi mật khẩu"},
                status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


def statistics_view(request):
    time_period = request.GET.get('time_period', 'year')
    object_type = request.GET.get('object_type', 'users')

    stats = {
        'user_stats': [],
        'post_stats': [],
        'notification_stats': [],
        'postsurvey_stats': []
    }

    current_year = datetime.now().year

    if time_period == 'year':
        for year in range(current_year - 4, current_year + 1):
            user_count = User.objects.filter(date_joined__year=year).count()
            post_count = Post.objects.filter(created_date__year=year).count()
            notification_count = Notification.objects.filter(created_date__year=year).count()
            postsurvey_count = PostSurvey.objects.filter(created_date__year=year).count()

            stats['user_stats'].append({'time_period': str(year), 'user_count': user_count})
            stats['post_stats'].append({'time_period': str(year), 'post_count': post_count})
            stats['notification_stats'].append({'time_period': str(year), 'notification_count': notification_count})
            stats['postsurvey_stats'].append({'time_period': str(year), 'postsurvey_count': postsurvey_count})

    elif time_period == 'quarter':
        for quarter in range(1, 5):
            start_date = datetime(current_year, (quarter - 1) * 3 + 1, 1)
            end_date = datetime(current_year, quarter * 3 + 1, 1) if quarter < 4 else datetime(current_year + 1, 1, 1)

            user_count = User.objects.filter(date_joined__gte=start_date, date_joined__lt=end_date).count()
            post_count = Post.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
            notification_count = Notification.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
            postsurvey_count = PostSurvey.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()

            stats['user_stats'].append({'time_period': f'Q{quarter}', 'user_count': user_count})
            stats['post_stats'].append({'time_period': f'Q{quarter}', 'post_count': post_count})
            stats['notification_stats'].append({'time_period': f'Q{quarter}', 'notification_count': notification_count})
            stats['postsurvey_stats'].append({'time_period': f'Q{quarter}', 'postsurvey_count': postsurvey_count})

    elif time_period == 'month':
        for month in range(1, 13):
            start_date = datetime(current_year, month, 1)
            end_date = datetime(current_year, month + 1, 1) if month < 12 else datetime(current_year + 1, 1, 1)

            user_count = User.objects.filter(date_joined__gte=start_date, date_joined__lt=end_date).count()
            post_count = Post.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
            notification_count = Notification.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
            postsurvey_count = PostSurvey.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()

            stats['user_stats'].append({'time_period': f'Tháng {month}', 'user_count': user_count})
            stats['post_stats'].append({'time_period': f'Tháng {month}', 'post_count': post_count})
            stats['notification_stats'].append({'time_period': f'Tháng {month}', 'notification_count': notification_count})
            stats['postsurvey_stats'].append({'time_period': f'Tháng {month}', 'postsurvey_count': postsurvey_count})

    return render(request, 'statistics_template.html', {
        'stats': json.dumps(stats),
        'time_period': time_period,
        'object_type': object_type
    })

from django.utils import timezone
#
# @api_view(['GET'])
# def statistics_api_view(request):
#     time_period = request.GET.get('time_period', 'year')
#     object_type = request.GET.get('object_type', 'users')
#
#     stats = {
#         'user_stats': [],
#         'post_stats': [],
#         'notification_stats': [],
#         'postsurvey_stats': []
#     }
#
#     current_year = timezone.now().year
#
#     if time_period == 'year':
#         for year in range(current_year - 4, current_year + 1):
#             start_date = timezone.make_aware(datetime(year, 1, 1))
#             end_date = timezone.make_aware(datetime(year + 1, 1, 1))
#
#             user_count = User.objects.filter(date_joined__gte=start_date, date_joined__lt=end_date).count()
#             post_count = Post.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
#             notification_count = Notification.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
#             postsurvey_count = PostSurvey.objects.filter(created_date__gte=start_date, created_date__lt=end_date).count()
#
#             stats['user_stats'].append({'time_period': str(year), 'user_count': user_count})
#             stats['post_stats'].append({'time_period': str(year), 'post_count': post_count})
#             stats['notification_stats'].append({'time_period': str(year), 'notification_count': notification_count})
#             stats['postsurvey_stats'].append({'time_period': str(year), 'postsurvey_count': postsurvey_count})
#
#     # Tương tự cho các thời gian khác (quarter, month)
#
#     return Response({
#         'stats': stats,
#         'object_type': object_type
#     })

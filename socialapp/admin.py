from django.contrib import admin
from django.contrib.auth.admin import GroupAdmin
from django.contrib.auth.models import Group
from django.db.models import Count
from django.template.backends.django import Template
from django.template.response import TemplateResponse

from socialapp.models import Notification, Post, User, Comment, Like, Haha, Heart, Tag, PostSurvey, Question, Answer
from django.utils.html import mark_safe
from django import forms
from ckeditor_uploader.widgets import CKEditorUploadingWidget
from django.urls import path


class NotificationForm(forms.ModelForm):
    content = forms.CharField(widget=CKEditorUploadingWidget)

    class Meta:
        model = Notification
        fields = '__all__'


class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'image', 'created_date', 'active']
    search_fields = ['title']
    list_filter = ['id', 'title', 'created_date']
    readonly_fields = ['image']
    form = NotificationForm

    # def avatar(self, notification):
    #     return mark_safe(f"<img src='/static/{notification.image.name}' width='120' height='120'/>")


class UserForm(forms.ModelForm):
    class Meta:
        model = User
        fields = ['username', 'password', 'first_name', 'last_name', 'email', 'is_staff', 'is_active', 'is_superuser']

    def clean_password(self):
        password = self.cleaned_data.get('password')
        return password
class UserAdmin(admin.ModelAdmin):
    form = UserForm
    list_display = ['username', 'avatar','cover','first_name', 'last_name', 'email', 'is_staff', 'is_active', 'is_superuser']
    list_filter = ['is_staff', 'is_active', 'is_superuser', 'groups']
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name', 'email','student_id', 'avatar', 'cover')}),
        ('Permissions', {'fields': ('is_active', 'is_staff','is_teacher', 'is_superuser', 'groups')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('username', 'password1', 'password2', 'is_active', 'is_staff', 'is_superuser', 'groups')
        }),
    )

    def save_model(self, request, obj, form, change):
        # Nếu có thay đổi mật khẩu, mã hóa nó trước khi lưu vào cơ sở dữ liệu
        if form.cleaned_data.get('password'):
            obj.set_password(form.cleaned_data['password'])
        super().save_model(request, obj, form, change)
    #
    # def avatar(self, user):
    #     return mark_safe(f"<img src='/static/{user.image.name}' width='120' height='120'/>")

    # def cover(self, user):
    #     return mark_safe(f"<img src='/static/{user.image.name}' width='120' height='120'/>")
    #

class MySocialMediaAdmin(admin.AdminSite):
        site_header = 'Mạng xã hội cho cựu sinh viên ĐH Mở'

        # Tiêm CSS vào trang Admin
        class Media:
            css = {
                'all': ('/templates/admin/admin.css',)
            }

        def avatar(self, user):
            return mark_safe(f"<img src='/static/{user.image.name}' width='120' height='120'/>")

        def cover(self, user):
            """Hiển thị cover của người dùng"""
            if user.cover:
                return mark_safe(f"<img src='{user.cover.url}' width='120' height='120'/>")
            return "No Cover"

class CommentAdmin(admin.ModelAdmin):
    def save_model(self, request, obj, form, change):
        if obj.post and not obj.post.user:
            # Nếu bài viết không có người dùng liên kết, hãy xử lý lỗi hoặc gán người dùng mặc định
            obj.post.user = request.user
        super().save_model(request, obj, form, change)

admin_site = MySocialMediaAdmin(name='formersocial')


admin_site.register(Notification, NotificationAdmin)
admin_site.register(Post)
admin_site.register(PostSurvey)
admin_site.register(Question)
admin_site.register(Answer)

admin_site.register(Like)
admin_site.register(Haha)
admin_site.register(Heart)
admin_site.register(Tag)


admin_site.register(User, UserAdmin)
# Hủy đăng ký mô hình Group mặc định và đăng ký lại vào admin_site
admin.site.unregister(Group)
admin_site.register(Group, GroupAdmin)

admin_site.register(Comment, CommentAdmin)



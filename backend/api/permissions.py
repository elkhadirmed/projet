from rest_framework import permissions


class IsAdmin(permissions.BasePermission):
    """Permission class for admin users"""
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'admin'


class IsAdminOrInstructor(permissions.BasePermission):
    """Permission class for admin and instructor users"""
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role in ['admin', 'instructor']


class IsAdminOrReadOnly(permissions.BasePermission):
    """Permission class that allows read-only access for all authenticated users, but write access only for admins"""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        if request.method in permissions.SAFE_METHODS:
            return True
        
        return request.user.role == 'admin'


class IsAdminOrInstructorOrReadOnly(permissions.BasePermission):
    """Permission class that allows read-only access for all authenticated users, but write access for admins and instructors"""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        if request.method in permissions.SAFE_METHODS:
            return True
        
        return request.user.role in ['admin', 'instructor']


class CanEnterMarks(permissions.BasePermission):
    """Permission class for entering marks - only admin and instructor"""
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role in ['admin', 'instructor']

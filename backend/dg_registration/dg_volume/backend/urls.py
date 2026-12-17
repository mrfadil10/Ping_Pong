from django.contrib import admin
from django.urls import path, include
from pages.views import CheckBlockedList, GetBlockList, RejectFriend, FriendReqState, UnBlockFriend, BlockFriend, Notificationzzzz, allFriendzzzz, Friendzzzz, CreateUserView, UserProfileView, AddFriendView, ListFriendsView, RemoveFriendView, FriendProfileView, LogoutView, UserSettingsView, PlayerSearchView, LeaderboardView, LeaderboardTopView, AnonymizeDataView, UserInfoView, DeleteUserView, PermanentDeleteAccountView, PermanentDeleteAccountView, RestoreAccountView, UserIsDeletedView, GoogleLoginView, LoadMessagesView, SearchFriends, PasswordLoginView, VerifyCodeView, GameResultView, PlayerStatsView, ExportDataView, TournamentsView
from pages.auth_cookies import CookieTokenRefreshView
from django.conf.urls.static import static
from django.urls import re_path
from django.views.static import serve
from django.conf import settings

urlpatterns = [
    path('admin/', admin.site.urls),
    path("api/user/register/", CreateUserView.as_view(), name="register"),
    path("api/token/", PasswordLoginView.as_view(), name="get_token"),
    path("api/token/refresh/", CookieTokenRefreshView.as_view(), name="refresh"),
    path("api/token/refresh", CookieTokenRefreshView.as_view(), name="refresh_no_slash"),
    path("api-auth/", include("rest_framework.urls")),
    path("api/", include("pages.urls")),
    path('api/user/profile/', UserProfileView.as_view(), name='user-profile'),
    path('api/add_friend/<str:username>/', AddFriendView.as_view(), name='add-friend'),
    path('api/friends/', ListFriendsView.as_view(), name='list-friends'),
    path('api/remove_friend/<str:username>/', RemoveFriendView.as_view(), name='remove-friend'),
    path('api/friend_profile/<str:username>/', FriendProfileView.as_view(), name='friend-profile'),
    path('api/logout/', LogoutView.as_view(), name='logout'),
    path('api/user/settings/', UserSettingsView.as_view(), name='user-settings'),
    path("api/players/search/", PlayerSearchView.as_view(), name='player-search'),
    path("api/user/leaderboard/", LeaderboardView.as_view(), name='leaderboard'),
    path("api/leaderboard/top/", LeaderboardTopView.as_view(), name='leaderboard-top'),
    path("api/tournaments/", TournamentsView.as_view(), name='tournaments'),
    path("api/user/anonymize-data/", AnonymizeDataView.as_view(), name='anonymize-data'),
    path('api/user/UserInfo/', UserInfoView.as_view(), name='user-info'),
    path('api/user/UserDelete/', DeleteUserView.as_view(), name='user-info'),
    path('api/user/permanent-delete/', PermanentDeleteAccountView.as_view(), name='permanent-delete'),
    path('api/user/restore/', RestoreAccountView.as_view(), name='restore-account'),
    path('api/user/is_deleted/', UserIsDeletedView.as_view(), name='user-status'),
    path('api/auth/google/', GoogleLoginView.as_view(), name='google-login'),
    path('accounts/', include('allauth.urls')),
    path('api/verify_code/', VerifyCodeView.as_view(), name='verify_code'),
    path('api/gameresults/', GameResultView.as_view(), name='gameresult-list'),
    path('api/stats/', PlayerStatsView.as_view(), name='player-stats'),
    path('api/user/export/', ExportDataView.as_view(), name='export-data'),
    # path('users/', WhoTalkedWith.as_view(), name='users'),
    path('api/users/', Friendzzzz.as_view(), name='users'),
    path('api/allfriendz/', allFriendzzzz.as_view(), name='allfrindz'),
    path('api/loadmessages/', LoadMessagesView.as_view(), name='loadmessages'),
    path('api/loadnotifications/', Notificationzzzz.as_view(), name='loadnotifications'),
    path('api/block_friend/<str:username>/', BlockFriend.as_view(), name='blockedfriend'),
    path('api/unblock_friend/<str:username>/', UnBlockFriend.as_view(), name='blockedfriend'),
    path('api/friendreq_state/<str:username>/', FriendReqState.as_view(), name='friendreqstate'),
    path('api/reject_friend/<str:username>/', RejectFriend.as_view(), name='rejectfriend'),
    path('api/check_block/<str:blocker_username>/<str:blocked_username>/', CheckBlockedList.as_view(), name='check_blocked'),
    path('api/block_list/', GetBlockList.as_view(), name='blocklist'),
    path('api/searchusers/<str:friendUsername>/', SearchFriends.as_view(), name='searchusers'),
    
]

# Uploaded avatars. static() only works with DEBUG on, so with DEBUG off Django
# serves /media/ itself (nginx forwards /media/ here). Fine at this project's scale.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT})]

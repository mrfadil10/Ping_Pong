from django.db import migrations


def recompute(apps, schema_editor):
    # Same rule as pages.consumers.achievements_for: First Win + one badge per two levels (max 7).
    UserProfile = apps.get_model('pages', 'UserProfile')
    for profile in UserProfile.objects.all().only('id', 'wins', 'level', 'achievements'):
        value = (1 if profile.wins >= 1 else 0) + min(max(profile.level, 0) // 2, 7)
        if profile.achievements != value:
            UserProfile.objects.filter(pk=profile.pk).update(achievements=value)


class Migration(migrations.Migration):

    dependencies = [
        ('pages', '0044_verificationcode_used_attempts'),
    ]

    operations = [
        migrations.RunPython(recompute, migrations.RunPython.noop),
    ]

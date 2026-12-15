from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('pages', '0043_remove_userprofile_trueusername'),
    ]

    operations = [
        migrations.AddField(
            model_name='verificationcode',
            name='used',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='verificationcode',
            name='attempts',
            field=models.PositiveSmallIntegerField(default=0),
        ),
    ]

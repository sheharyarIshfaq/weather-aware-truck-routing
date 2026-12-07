from rest_framework import serializers


class PointSerializer(serializers.Serializer):
    lon = serializers.FloatField(min_value=-180, max_value=180)
    lat = serializers.FloatField(min_value=-90, max_value=90)


class PlanRequestSerializer(serializers.Serializer):
    origin = PointSerializer()
    destination = PointSerializer()
    departure = serializers.DateTimeField()
    load_lb = serializers.IntegerField(min_value=0)
    interval_mi = serializers.ChoiceField(choices=[10, 25, 50])

    def validate(self, data):
        if data['origin'] == data['destination']:
            raise serializers.ValidationError('Start and destination are the same place.')
        return data


class GeocodeQuerySerializer(serializers.Serializer):
    q = serializers.CharField(max_length=100)

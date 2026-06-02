from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User, UserRole, Department


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ('id', 'name', 'code', 'created_at')


class UserSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department_obj.name', read_only=True)
    department_code = serializers.CharField(source='department_obj.code', read_only=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'role', 
                  'employee_id', 'employee_number', 'department_obj', 'department_name', 
                  'department_code', 'phone_number', 'is_active', 'is_superuser',
                  'created_at', 'updated_at', 'date_joined')
        read_only_fields = ('id', 'employee_number', 'created_at', 'updated_at', 'date_joined', 'is_superuser')

    def create(self, validated_data):
        # Extract password if provided
        password = self.context.get('password')
        user = User.objects.create(**validated_data)
        if password:
            user.set_password(password)
            user.save()
        return user


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)
    full_name = serializers.CharField(write_only=True, required=True)
    role = serializers.ChoiceField(choices=UserRole.choices, required=True)
    # Department fields
    department_id = serializers.IntegerField(write_only=True, required=False)
    new_department_name = serializers.CharField(write_only=True, required=False)
    new_department_code = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'full_name', 'role', 'is_active', 
                  'department_id', 'new_department_name', 'new_department_code')
        
    def validate(self, data):
        role = data.get('role')
        if role == UserRole.HOD:
            new_dept_name = data.get('new_department_name')
            new_dept_code = data.get('new_department_code')
            if not new_dept_name or not new_dept_code:
                raise serializers.ValidationError("HOD must provide a new department name and code.")
            
            # Ensure department name and code are unique before creation
            if Department.objects.filter(name__iexact=new_dept_name).exists():
                raise serializers.ValidationError("A department with this name already exists.")
            if Department.objects.filter(code__iexact=new_dept_code).exists():
                raise serializers.ValidationError("A department with this code already exists.")
        else:
            dept_id = data.get('department_id')
            if not dept_id:
                raise serializers.ValidationError("Clerk/Worker must select an existing department.")
            
            # Enforce Role Quotas
            if role == UserRole.CLERK:
                if User.objects.filter(role=UserRole.CLERK, department_obj_id=dept_id, is_active=True).exists():
                    raise serializers.ValidationError("This department already has a Clerk.")
                    
            if role == UserRole.HOD:
                if User.objects.filter(role=UserRole.HOD, department_obj_id=dept_id, is_active=True).exists():
                    raise serializers.ValidationError("This department already has an HOD.")
        return data

    def create(self, validated_data):
        password = validated_data.pop('password')
        full_name = validated_data.pop('full_name')
        role = validated_data.pop('role')
        
        # Auto-approve HODs, others require manual approval
        is_active = True if role == UserRole.HOD else False
        
        # Department logic
        department_id = validated_data.pop('department_id', None)
        new_dept_name = validated_data.pop('new_department_name', None)
        new_dept_code = validated_data.pop('new_department_code', None)
        
        department = None
        if role == UserRole.HOD:
            department = Department.objects.create(name=new_dept_name, code=new_dept_code)
        elif department_id:
            try:
                department = Department.objects.get(id=department_id)
            except Department.DoesNotExist:
                raise serializers.ValidationError({"department_id": "Department does not exist."})

        # Split full_name into first and last name
        name_parts = full_name.split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''
        
        # Generate a unique employee_id for self-registration
        import uuid
        employee_id = f"SELF-{uuid.uuid4().hex[:8].upper()}"
        
        user = User.objects.create(
            first_name=first_name,
            last_name=last_name,
            employee_id=employee_id,
            role=role,
            is_active=is_active,
            department_obj=department,
            **validated_data
        )
        user.set_password(password)
        user.save()
        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')

        if username and password:
            user_obj = None
            # Check if username is an email
            if '@' in username:
                try:
                    # Case-insensitive email lookup
                    user_obj = User.objects.get(email__iexact=username)
                    username = user_obj.username
                except User.DoesNotExist:
                    raise serializers.ValidationError({'error': 'User with this email not found.'})
            else:
                try:
                    user_obj = User.objects.get(username=username)
                except User.DoesNotExist:
                    raise serializers.ValidationError({'error': 'User not found.'})

            user = authenticate(username=username, password=password)
            
            if not user:
                raise serializers.ValidationError({'error': 'Incorrect password.'})
                
            if not user.is_active:
                raise serializers.ValidationError({'error': 'Your account is pending approval.'})
                
            attrs['user'] = user
        else:
            raise serializers.ValidationError({'error': 'Must include username and password.'})
        return attrs

from typing import List, Optional
from datetime import date, datetime
from ninja import ModelSchema, Schema
from pydantic import Field, AliasPath
from api.constants import WellKnownRoles
from api.models.teams import Team, TeamMember, TeamInvitation, InviteStatus

TEAM_MANAGERS = (
    WellKnownRoles.ADMINISTRATOR.value,
    WellKnownRoles.MASTER_ADMINISTRATOR.value,
    WellKnownRoles.DATA_MANAGER.value,
    WellKnownRoles.DATA_MANAGER_ANIMALS.value,
    WellKnownRoles.DATA_MANAGER_PLANTS.value,
    WellKnownRoles.DATA_MANAGER_BOTH.value,
)


class TeamMemberOut(ModelSchema):
    join_date: date
    leave_date: Optional[date] = None
    subject: str = Field(..., validation_alias=AliasPath("user", "subject"))
    name: str

    class Meta:
        model = TeamMember
        fields = ["join_date", "leave_date"]

    @staticmethod
    def resolve_name(obj):
        return obj.user.moniker


class InvitationOut(ModelSchema):
    id: int = Field(..., validation_alias=AliasPath("id"))

    agencies: Optional[str] = None
    date_stamp: datetime
    description: str = Field(..., validation_alias=AliasPath("team", "description"))
    employers: Optional[str] = None
    founding_date: date = Field(
        ..., validation_alias=AliasPath("team", "founding_date")
    )
    name: str = Field(..., validation_alias=AliasPath("team", "name"))
    founder: str
    invitee: str
    status: InviteStatus

    class Meta:
        model = TeamInvitation
        fields = [
            "date_stamp",
            "id",
            "status",
        ]

    @staticmethod
    def resolve_founder(obj) -> str:
        return obj.team.founder.moniker

    @staticmethod
    def resolve_invitee(obj) -> str:
        return obj.recipient.moniker

    @staticmethod
    def resolve_agencies(obj) -> Optional[str]:
        return ", ".join([agency.full for agency in obj.team.agencies.all()]) or None

    @staticmethod
    def resolve_employers(obj) -> Optional[str]:
        return (
            ", ".join([employer.full for employer in obj.team.employers.all()]) or None
        )


class SingleTeamOut(ModelSchema):
    agencies: Optional[str]
    can_edit: bool
    employers: Optional[str]
    founder: str
    invitations: Optional[List[InvitationOut]] = None
    members: List[TeamMemberOut]

    class Meta:
        model = Team
        fields = [
            "name",
            "founding_date",
            "id",
            "description",
        ]

    @staticmethod
    def resolve_founder(obj) -> str:
        return obj.founder.moniker

    @staticmethod
    def resolve_agencies(obj) -> Optional[str]:
        return ", ".join([agency.full for agency in obj.agencies.all()]) or None

    @staticmethod
    def resolve_can_edit(obj, context) -> bool:
        """
        Only trigger edit flags for Team Leaders.
        """
        return context["request"].auth == obj.founder

    @staticmethod
    def resolve_employers(obj) -> Optional[str]:
        return ", ".join([employer.full for employer in obj.employers.all()]) or None

    @staticmethod
    def resolve_invitations(obj, context):
        """
        Add Invitation details only if requestee is team founder
        """
        if context["request"].auth != obj.founder:
            return None
        return TeamInvitation.objects.filter(team=obj).order_by("-date_stamp")

    @staticmethod
    def resolve_members(obj) -> List[TeamMemberOut]:
        return TeamMember.objects.filter(team=obj, leave_date=None)


class TeamMembershipRowOut(ModelSchema):
    description: str = Field(..., validation_alias=AliasPath("team", "description"))
    team_founder: str
    team_name: str = Field(..., validation_alias=AliasPath("team", "name"))
    team_id: int = Field(..., validation_alias=AliasPath("team", "id"))

    class Meta:
        model = TeamMember
        fields = ["join_date"]

    @staticmethod
    def resolve_team_founder(obj) -> str:
        return obj.team.founder.moniker


class TeamMembershipOut(Schema):
    """
    Returns Teams belonging to a User, includes permission to create a new team
    """

    can_create_team: bool
    teams: List[TeamMembershipRowOut]

    @staticmethod
    def resolve_can_create_team(_, context):
        return context["request"].auth.has_any_role(list(TEAM_MANAGERS))


class TeamSuggestedUserOut(Schema):
    code: str = Field(..., alias="subject")
    full_name: str

    class Config:
        from_attributes = True

    @staticmethod
    def resolve_full_name(obj) -> str:
        return obj.moniker

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, Mail, MapPin } from 'lucide-react';

const Team = () => {
  const teamMembers = [
    {
      name: "Sarah Johnson",
      role: "Head of Data Science",
      department: "Data Science",
      email: "sarah.johnson@company.com",
      location: "New York, NY",
      skills: ["Machine Learning", "Python", "R", "Statistics"],
      experience: "8 years"
    },
    {
      name: "Mike Chen",
      role: "Senior Data Engineer",
      department: "Data Engineering",
      email: "mike.chen@company.com",
      location: "San Francisco, CA",
      skills: ["AWS", "Python", "SQL", "Apache Spark"],
      experience: "6 years"
    },
    {
      name: "Emily Rodriguez",
      role: "Business Analyst",
      department: "Business Analytics",
      email: "emily.rodriguez@company.com",
      location: "Chicago, IL",
      skills: ["Tableau", "SQL", "Excel", "Business Intelligence"],
      experience: "4 years"
    },
    {
      name: "David Kim",
      role: "Data Scientist",
      department: "Data Science",
      email: "david.kim@company.com",
      location: "Seattle, WA",
      skills: ["Python", "TensorFlow", "Deep Learning", "NLP"],
      experience: "5 years"
    },
    {
      name: "Lisa Wang",
      role: "Analytics Engineer",
      department: "Data Engineering",
      email: "lisa.wang@company.com",
      location: "Austin, TX",
      skills: ["dbt", "SQL", "Python", "Data Modeling"],
      experience: "3 years"
    },
    {
      name: "James Wilson",
      role: "Business Intelligence Developer",
      department: "Business Analytics",
      email: "james.wilson@company.com",
      location: "Boston, MA",
      skills: ["Power BI", "SQL Server", "DAX", "SSRS"],
      experience: "7 years"
    }
  ];

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('');
  };

  const getDepartmentColor = (department: string) => {
    switch (department) {
      case 'Data Science': return 'default';
      case 'Data Engineering': return 'secondary';
      case 'Business Analytics': return 'outline';
      default: return 'outline';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Team</h1>
        <p className="text-muted-foreground">
          Meet your analytics team members and their expertise
        </p>
      </div>

      {/* Team Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Team Overview
          </CardTitle>
          <CardDescription>
            {teamMembers.length} team members across {new Set(teamMembers.map(m => m.department)).size} departments
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Team Members Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {teamMembers.map((member, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-lg">{member.name}</CardTitle>
                  <CardDescription>{member.role}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant={getDepartmentColor(member.department)}>
                  {member.department}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {member.experience}
                </span>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{member.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{member.location}</span>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium mb-2">Skills</h4>
                <div className="flex flex-wrap gap-1">
                  {member.skills.map((skill, skillIndex) => (
                    <Badge key={skillIndex} variant="outline" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Team;
export const applicationStatusMessage = (status, job) => {
  const label = job?.title
    ? `${job.title}${job.company ? ` at ${job.company}` : ""}`
    : "your job application";

  switch (status) {
    case "accepted":
      return `Your application for ${label} was accepted!`;
    case "rejected":
      return `Your application for ${label} was not selected.`;
    case "reviewing":
      return `Your application for ${label} is under review.`;
    default:
      return `Your application for ${label} was updated.`;
  }
};

export const applicationToJSON = (a) => ({
  id: a._id.toString(),
  status: a.status,
  createdAt: a.createdAt,
  user: a.user?.name
    ? {
        id: a.user._id.toString(),
        name: a.user.name,
        email: a.user.email,
        avatar: a.user.avatar || "",
      }
    : null,
  job: a.job?.title
    ? {
        id: a.job._id.toString(),
        title: a.job.title,
        company: a.job.company,
        postedBy: a.job.postedBy?.toString() || null,
      }
    : null,
});

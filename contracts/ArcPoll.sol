// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ArcPoll {
    struct Poll { address creator; string question; uint256 endTime; uint256 totalVotes; bool closed; uint256 createdAt; }
    Poll[] public polls;
    mapping(uint256 => string[]) public options;
    mapping(uint256 => uint256[]) public voteCounts;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => uint256)) public voterChoice;
    event PollCreated(uint256 indexed id, address creator, string question);
    event Voted(uint256 indexed id, address voter, uint256 option);
    function create(string calldata question, string[] calldata opts, uint256 durationHours) external {
        require(opts.length >= 2 && opts.length <= 8, "2-8 options");
        uint256 id = polls.length;
        polls.push(Poll(msg.sender, question, block.timestamp + durationHours*1 hours, 0, false, block.timestamp));
        for (uint256 i=0;i<opts.length;i++){ options[id].push(opts[i]); voteCounts[id].push(0); }
        emit PollCreated(id, msg.sender, question);
    }
    function vote(uint256 id, uint256 option) external {
        Poll storage p = polls[id];
        require(block.timestamp < p.endTime && !p.closed, "Closed");
        require(!hasVoted[id][msg.sender], "Already voted");
        require(option < options[id].length, "Bad option");
        hasVoted[id][msg.sender] = true; voterChoice[id][msg.sender] = option;
        voteCounts[id][option]++; p.totalVotes++;
        emit Voted(id, msg.sender, option);
    }
    function getPoll(uint256 id) external view returns (Poll memory) { return polls[id]; }
    function getOptions(uint256 id) external view returns (string[] memory, uint256[] memory) { return (options[id], voteCounts[id]); }
    function getMyVote(uint256 id, address u) external view returns (bool, uint256) { return (hasVoted[id][u], voterChoice[id][u]); }
    function totalPolls() external view returns (uint256) { return polls.length; }
}